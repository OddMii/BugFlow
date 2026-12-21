import type { SortOrder } from "mongoose";
import { NotFoundError } from "../../shared/http/httpErrors";
import ProjectModel from "./projects.model";
import type { CreateProjectInput, ListProjectsQuery, UpdateProjectInput } from "./projects.schemas";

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

export const updateProject = async (id: string, input: UpdateProjectInput) => {
  const project = await getProject(id);
  // set() + save() runs every schema rule on the whole project, not only on the changed fields.
  project.set(toDatabaseFields(input));
  return project.save();
};

export const deleteProject = async (id: string) => {
  const project = await ProjectModel.findByIdAndDelete(id);
  if (!project) throw new NotFoundError("Project");
};
