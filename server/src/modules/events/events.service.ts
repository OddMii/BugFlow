import type { ClientSession } from "mongoose";
import type { Integration } from "../apiKeys";
import { findEnvironmentIdByName } from "../projects";
import { toEventResponse } from "./events.dto";
import EventModel from "./events.model";
import type { EventInput } from "./events.types";

export const createEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput) => {
  const environmentId = input.environment ? await findEnvironmentIdByName(integration.projectId, input.environment) : null;
  const saved = await EventModel.create({
    ...input,
    projectId: integration.projectId,
    apiKeyId: integration.id,
    environmentId,
    receivedAt: new Date(),
  });
  return toEventResponse(saved);
};

export const deleteEventsOfProject = async (projectId: string, session?: ClientSession) => {
  await EventModel.deleteMany({ projectId }, { session });
};
