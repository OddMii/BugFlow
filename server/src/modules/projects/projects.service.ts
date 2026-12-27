import type { ClientSession, SortOrder } from "mongoose";
import { runInTransaction } from "../../shared/database/transaction";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/http/httpErrors";
import ProjectModel, { MAX_ENVIRONMENTS } from "./projects.model";
import type { CreateProjectInput, EnvironmentBody, ListProjectsQuery, UpdateProjectInput } from "./projects.schemas";

const SORTS: Record<ListProjectsQuery["sort"], Record<string, SortOrder>> = {
  updated: { updatedAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "name-asc": { name: 1 },
  "name-desc": { name: -1 },
};

// The search text is typed by a user, so special regex characters must be treated as plain text.
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The API sends `id`, MongoDB stores `_id`.
const toDatabaseEnvironments = (environments: NonNullable<CreateProjectInput["environments"]>) =>
  environments.map(({ id, name }) => (id ? { _id: id, name } : { name }));

const toDatabaseFields = ({ environments, ...rest }: UpdateProjectInput) => ({
  ...rest,
  ...(environments && { environments: toDatabaseEnvironments(environments) }),
});

export const listProjects = ({ search, sort }: ListProjectsQuery) =>
  ProjectModel.find(search ? { name: { $regex: escapeRegExp(search), $options: "i" } } : {})
    // _id keeps the order stable when two projects have the same date or name.
    .sort({ ...SORTS[sort], _id: 1 })
    // Strength 2 means "a" and "A" sort together.
    .collation({ locale: "en", strength: 2 });

export const getProject = async (id: string) => {
  const project = await ProjectModel.findById(id);
  if (!project) throw new NotFoundError("Project");
  return project;
};

export const createProject = (input: CreateProjectInput) => ProjectModel.create(toDatabaseFields(input));

type EnvironmentsDeletedListener = (projectId: string, environmentIds: string[]) => Promise<void>;
const environmentsDeletedListeners: EnvironmentsDeletedListener[] = [];

// Like onProjectDeleted: lets another module clean up when environments are removed (DELETE or PATCH).
export const onEnvironmentsDeleted = (listener: EnvironmentsDeletedListener) => {
  environmentsDeletedListeners.push(listener);
  return () => {
    environmentsDeletedListeners.splice(environmentsDeletedListeners.indexOf(listener), 1);
  };
};

const notifyEnvironmentsDeleted = async (projectId: string, environmentIds: string[]) => {
  if (environmentIds.length === 0) return;
  for (const listener of environmentsDeletedListeners) await listener(projectId, environmentIds);
};

export const updateProject = async (id: string, input: UpdateProjectInput) => {
  const project = await getProject(id);
  const idsBefore = project.environments.map((environment) => String(environment._id));
  // set() + save() runs every schema rule on the whole project, not only on the changed fields.
  project.set(toDatabaseFields(input));
  const saved = await project.save();
  // Saved first, so nothing is cleaned up for a change that was refused.
  const idsAfter = new Set(saved.environments.map((environment) => String(environment._id)));
  await notifyEnvironmentsDeleted(id, idsBefore.filter((environmentId) => !idsAfter.has(environmentId)));
  return saved;
};

// The session is set when the deletion runs in a transaction: the listener must pass it to its database calls.
type ProjectDeletedListener = (projectId: string, session?: ClientSession) => Promise<void>;
const projectDeletedListeners: ProjectDeletedListener[] = [];

// Lets another module clean up when a project is deleted, without a circular import; app.ts connects them.
export const onProjectDeleted = (listener: ProjectDeletedListener) => {
  projectDeletedListeners.push(listener);
  return () => {
    projectDeletedListeners.splice(projectDeletedListeners.indexOf(listener), 1);
  };
};

// One transaction, so no orphans if a step fails; without transaction support the project goes first.
export const deleteProject = (id: string) =>
  runInTransaction(async (session) => {
    const project = await ProjectModel.findByIdAndDelete(id, { session });
    if (!project) throw new NotFoundError("Project");
    for (const listener of projectDeletedListeners) await listener(id, session);
  });

type LoadedProject = Awaited<ReturnType<typeof getProject>>;

// Environments live inside the project, so each change loads, edits and saves it (save() runs the schema rules).
const findEnvironment = (project: LoadedProject, environmentId: string) => {
  const environment = project.environments.id(environmentId);
  if (!environment) throw new NotFoundError("Environment");
  return environment;
};

// Names are compared without case, like the project name ("QA" and "qa" are the same).
const assertNameIsFree = (project: LoadedProject, name: string, ignoreId?: string) => {
  const taken = project.environments.some(
    (environment) => String(environment._id) !== ignoreId && environment.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new ConflictError("Environment name is already in use", [{ field: "name", message: "Is already in use" }]);
};

export const listEnvironments = async (projectId: string) => (await getProject(projectId)).environments;

export const addEnvironment = async (projectId: string, { name }: EnvironmentBody) => {
  const project = await getProject(projectId);
  if (project.environments.length >= MAX_ENVIRONMENTS) {
    throw new ConflictError(`A project can have up to ${MAX_ENVIRONMENTS} environments`);
  }
  assertNameIsFree(project, name);
  project.environments.push({ name });
  await project.save();
  // The new environment is the last one.
  return project.environments[project.environments.length - 1];
};

export const renameEnvironment = async (projectId: string, environmentId: string, { name }: EnvironmentBody) => {
  const project = await getProject(projectId);
  const environment = findEnvironment(project, environmentId);
  assertNameIsFree(project, name, environmentId);
  // The id stays the same, so bugs that point to this environment keep working.
  environment.name = name;
  await project.save();
  return environment;
};

export const deleteEnvironment = async (projectId: string, environmentId: string) => {
  const project = await getProject(projectId);
  findEnvironment(project, environmentId).deleteOne();
  await project.save();
  await notifyEnvironmentsDeleted(projectId, [environmentId]);
};

// The two functions below are used by the incidents module (through index.ts).

// Next BUG number of a project; $inc is atomic, so a number is never reused or given twice.
export const reserveIncidentNumber = async (projectId: string, session?: ClientSession) => {
  const project = await ProjectModel.findByIdAndUpdate(
    projectId,
    { $inc: { incidentCounter: 1 } },
    // Giving out a number is not a change the user made to the project.
    { new: true, timestamps: false, session },
  );
  if (!project) throw new NotFoundError("Project");
  return project.incidentCounter;
};

export const assertProjectEnvironment = async (projectId: string, environmentId: string) => {
  const project = await getProject(projectId);
  if (!project.environments.id(environmentId)) {
    throw new ValidationError([{ field: "environmentId", message: "Is not an environment of this project" }]);
  }
};

// For modules that own data of a project (API keys): throws NotFoundError when the project does not exist.
export const assertProjectExists = async (id: string) => {
  await getProject(id);
};

// For the events module: the id of the environment with this name (any letter case), or null when there is none.
export const findEnvironmentIdByName = async (projectId: string, name: string): Promise<string | null> => {
  const project = await getProject(projectId);
  const wanted = name.trim().toLowerCase();
  const found = project.environments.find((environment) => environment.name.trim().toLowerCase() === wanted);
  return found ? String(found._id) : null;
};
