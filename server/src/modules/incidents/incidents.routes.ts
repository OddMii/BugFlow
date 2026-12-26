import { Router } from "express";
import { validate } from "../../shared/http/validate";
import {
  changeStatusBody,
  createIncidentBody,
  incidentIdParams,
  listIncidentsQuery,
  updateIncidentBody,
} from "./incidents.schemas";
import {
  changeIncidentStatus,
  createIncident,
  deleteIncident,
  getIncidentDetails,
  listIncidents,
  updateIncident,
} from "./incidents.service";

const incidentsRouter = Router();

incidentsRouter.get("/", validate({ query: listIncidentsQuery }), async (req, res) => {
  res.json(await listIncidents(req.query));
});

incidentsRouter.post("/", validate({ body: createIncidentBody }), async (req, res) => {
  res.status(201).json(await createIncident(req.body));
});

incidentsRouter.get("/:id", validate({ params: incidentIdParams }), async (req, res) => {
  res.json(await getIncidentDetails(req.params.id));
});

incidentsRouter.patch("/:id", validate({ params: incidentIdParams, body: updateIncidentBody }), async (req, res) => {
  res.json(await updateIncident(req.params.id, req.body));
});

incidentsRouter.post("/:id/status", validate({ params: incidentIdParams, body: changeStatusBody }), async (req, res) => {
  res.json(await changeIncidentStatus(req.params.id, req.body));
});

incidentsRouter.delete("/:id", validate({ params: incidentIdParams }), async (req, res) => {
  await deleteIncident(req.params.id);
  res.status(204).end();
});

export default incidentsRouter;
