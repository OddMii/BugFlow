import { Schema, model } from "mongoose";
import type { HydratedDocument, InferSchemaType } from "mongoose";

// Same limits and options as the bug report form in the client. If you change one side, change the other too.
export const TITLE_MIN_LENGTH = 2;
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MIN_LENGTH = 2;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const STEPS_MAX_LENGTH = 2000;
export const BEHAVIOR_MAX_LENGTH = 1000;
export const AFFECTED_URL_MAX_LENGTH = 2048;
export const RESOLUTION_NOTE_MAX_LENGTH = 500;

export const INCIDENT_CATEGORIES = [
  "Functional",
  "UI / Visual",
  "Responsive",
  "Logic",
  "Performance",
  "Frontend",
  "Backend",
  "Security",
  "Other",
] as const;
export const INCIDENT_SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
export const INCIDENT_STATUSES = ["open", "investigating", "resolved"] as const;
export const STATUS_CHANGE_TRIGGERS = ["user", "system"] as const;
export const INCIDENT_SOURCES = ["manual", "automatic"] as const;
export type IncidentSource = (typeof INCIDENT_SOURCES)[number];

// The client accepts any valid URL here, so this only checks that the text can be read as one.
const isUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

// MongoDB calls the id `_id`, but the client expects `id`. This renames it in the JSON we send.
const withPublicId = (_doc: unknown, { _id, ...rest }: { _id?: unknown }) => ({ id: String(_id), ...rest });

// One record for every status change. Creating an incident is not a change (createdAt marks it).
const statusChangeSchema = new Schema(
  {
    previousStatus: { type: String, enum: INCIDENT_STATUSES, required: true },
    newStatus: { type: String, enum: INCIDENT_STATUSES, required: true },
    changedAt: { type: Date, required: true, default: Date.now },
    // Only a resolving change keeps the resolution note.
    note: { type: String, trim: true, maxlength: RESOLUTION_NOTE_MAX_LENGTH },
    triggeredBy: { type: String, enum: STATUS_CHANGE_TRIGGERS },
  },
  { _id: true, toJSON: { transform: withPublicId } },
);

const optionalText = (maxlength: number) => ({
  type: String,
  trim: true,
  maxlength,
  set: (value?: string) => (value === undefined || value.trim() === "" ? undefined : value),
});

function isAutomatic(this: { source?: IncidentSource | null }) {
  return this.source === "automatic";
}

const incidentSchema = new Schema(
  {
    // The project is another module's data, so it is only an id here (no import from that module).
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    // The BUG number inside the project (BUG-001). It is given out by the project's counter and never reused.
    number: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, minlength: TITLE_MIN_LENGTH, maxlength: TITLE_MAX_LENGTH },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: DESCRIPTION_MIN_LENGTH,
      maxlength: DESCRIPTION_MAX_LENGTH,
    },
    category: { type: String, enum: INCIDENT_CATEGORIES, required: true },
    severity: { type: String, enum: INCIDENT_SEVERITIES, required: true },
    status: { type: String, enum: INCIDENT_STATUSES, default: "open" },
    // The id of an environment of the project. null means the environment is unknown.
    environmentId: { type: Schema.Types.ObjectId, default: null },
    source: { type: String, enum: INCIDENT_SOURCES, default: "manual" },
    // Identifies the group of errors this incident stands for.
    fingerprint: { type: String, required: isAutomatic },
    // How many events belong to this incident.
    occurrenceCount: { type: Number, required: isAutomatic, min: 1 },
    firstSeenAt: { type: Date, required: isAutomatic },
    lastSeenAt: { type: Date, required: isAutomatic },
    latestEventId: { type: Schema.Types.ObjectId, ref: "Event", required: isAutomatic },
    stepsToReproduce: optionalText(STEPS_MAX_LENGTH),
    expectedBehavior: optionalText(BEHAVIOR_MAX_LENGTH),
    actualBehavior: optionalText(BEHAVIOR_MAX_LENGTH),
    affectedUrl: {
      ...optionalText(AFFECTED_URL_MAX_LENGTH),
      validate: { validator: isUrl, message: "Must be a valid URL" },
    },
    resolvedAt: {
      type: Date,
      validate: {
        validator(this: { status?: string }, value?: Date) {
          return value === undefined || this.status === "resolved";
        },
        message: "Only a resolved incident has a resolution date",
      },
    },
    resolutionNote: {
      ...optionalText(RESOLUTION_NOTE_MAX_LENGTH),
      validate: {
        validator(this: { status?: string }, value?: string) {
          return value === undefined || this.status === "resolved";
        },
        message: "Only a resolved incident has a resolution note",
      },
    },
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false, transform: withPublicId },
  },
);

// A BUG number is used once per project.
incidentSchema.index({ projectId: 1, number: 1 }, { unique: true });
incidentSchema.index({ projectId: 1, updatedAt: -1 });
// One automatic incident per error. Partial: manual incidents have no fingerprint, so they are not limited.
incidentSchema.index(
  { projectId: 1, fingerprint: 1 },
  { unique: true, partialFilterExpression: { source: "automatic" } },
);

export type Incident = InferSchemaType<typeof incidentSchema>;
export type IncidentDocument = HydratedDocument<Incident>;

const IncidentModel = model("Incident", incidentSchema);

export default IncidentModel;
