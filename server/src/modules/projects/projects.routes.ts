import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { createProjectBody, listProjectsQuery, projectIdParams, updateProjectBody } from "./projects.schemas";
import { createProject, deleteProject, getProject, listProjects, updateProject } from "./projects.service";

const projectsRouter = Router();

projectsRouter.get("/", validate({ query: listProjectsQuery }), async (req, res) => {
  res.json(await listProjects(req.query));
});

projectsRouter.post("/", validate({ body: createProjectBody }), async (req, res) => {
  res.status(201).json(await createProject(req.body));
});

projectsRouter.get("/:id", validate({ params: projectIdParams }), async (req, res) => {
  res.json(await getProject(req.params.id));
});

projectsRouter.patch("/:id", validate({ params: projectIdParams, body: updateProjectBody }), async (req, res) => {
  res.json(await updateProject(req.params.id, req.body));
});

projectsRouter.delete("/:id", validate({ params: projectIdParams }), async (req, res) => {
  await deleteProject(req.params.id);
  res.status(204).end();
});

export default projectsRouter;
