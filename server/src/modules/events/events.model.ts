import { Schema, model, mongo } from "mongoose";
import { EVENT_TYPES } from "./events.types";

export const EVENT_MESSAGE_MAX_LENGTH = 2000;

const eventSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    apiKeyId: { type: Schema.Types.ObjectId, ref: "ApiKey", required: true },
    type: { type: String, enum: EVENT_TYPES, required: true },
    message: { type: String, required: true, maxlength: EVENT_MESSAGE_MAX_LENGTH },
    errorName: String,
    stackTrace: String,
    environmentId: { type: Schema.Types.ObjectId, default: null },
    environment: String,
    service: String,
    endpoint: String,
    method: String,
    statusCode: Number,
    responseTime: Number,
    appVersion: String,
    // Optional: older events have neither, and incidentId is removed when the incident is deleted.
    fingerprint: { type: String, required: false },
    incidentId: { type: Schema.Types.ObjectId, ref: "Incident", required: false },
    timestamp: { type: Date, default: Date.now },
    receivedAt: { type: Date, default: Date.now },
  },
  { collection: "events", versionKey: false },
);

eventSchema.index({ projectId: 1, receivedAt: -1 });
eventSchema.index({ apiKeyId: 1, receivedAt: -1 });
// Not unique: many events can be the same error.
eventSchema.index({ projectId: 1, fingerprint: 1 });
eventSchema.index({ incidentId: 1, receivedAt: -1, _id: -1 });

const EventModel = model("Event", eventSchema);

const OLD_INCIDENT_INDEX = "incidentId_1_receivedAt_-1";
// MongoDB's codes for a missing collection and a missing index.
const NOTHING_TO_DROP = [26, 27];

export const dropReplacedEventIndex = async () => {
  try {
    await EventModel.collection.dropIndex(OLD_INCIDENT_INDEX);
  } catch (error) {
    if (!(error instanceof mongo.MongoServerError) || !NOTHING_TO_DROP.includes(Number(error.code))) throw error;
  }
};

export default EventModel;
