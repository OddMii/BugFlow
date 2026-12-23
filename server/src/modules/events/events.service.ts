import type { ClientSession } from "mongoose";
import type { Integration } from "../apiKeys";
import { assertProjectExists, findEnvironmentIdByName } from "../projects";
import EventModel from "./events.model";
import type { EventAck, EventInput } from "./events.types";

// Only a receipt goes back: the sender does not need its event again.
export const createEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput): Promise<EventAck> => {
  await assertProjectExists(integration.projectId);
  const environmentId = input.environment ? await findEnvironmentIdByName(integration.projectId, input.environment) : null;
  const saved = await EventModel.create({
    ...input,
    projectId: integration.projectId,
    apiKeyId: integration.id,
    environmentId,
    receivedAt: new Date(),
  });
  return { id: String(saved._id), status: "received" };
};

export const deleteEventsOfProject = async (projectId: string, session?: ClientSession) => {
  await EventModel.deleteMany({ projectId }, { session });
};
