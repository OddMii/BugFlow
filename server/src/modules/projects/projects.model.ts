import { Schema, model } from "mongoose";
import type { HydratedDocument, InferSchemaType } from "mongoose";

// Same limits as the form in the client. If you change one side, change the other too.
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 50;
export const DESCRIPTION_MIN_LENGTH = 2;
export const DESCRIPTION_MAX_LENGTH = 200;
export const MAX_TECHNOLOGIES = 30;
export const TECHNOLOGY_MAX_LENGTH = 50;
export const WEBSITE_URL_MAX_LENGTH = 2048;
export const MAX_ENVIRONMENTS = 5;
export const ENVIRONMENT_NAME_MAX_LENGTH = 50;

export const PROJECT_ICONS = [
  "cart",
  "cloud",
  "cpu",
  "database",
  "dollar",
  "folder",
  "globe",
  "graph",
  "mobile",
  "server",
  "shield",
] as const;

// The app shows "Unknown" for a bug with no environment, so a real environment can't use these names.
const RESERVED_ENVIRONMENT_NAMES = ["unknown", "not specified", "unknown / not specified"];

export const isHttpUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

const hasUniqueNames = (environments: { name: string }[]) => {
  const names = environments.map((environment) => environment.name.toLowerCase());
  return new Set(names).size === names.length;
};

// MongoDB calls the id `_id`, but the client expects `id`. This renames it in the JSON we send.
const withPublicId = (_doc: unknown, { _id, ...rest }: { _id?: unknown }) => ({ id: String(_id), ...rest });

// Each environment gets its own id. Bugs will use that id, so renaming an environment won't break them.
const environmentSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: ENVIRONMENT_NAME_MAX_LENGTH,
      validate: {
        validator: (name: string) => !RESERVED_ENVIRONMENT_NAMES.includes(name.toLowerCase()),
        message: "This name is reserved for an unknown environment",
      },
    },
  },
  { _id: true, toJSON: { transform: withPublicId } },
);

const projectSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: NAME_MIN_LENGTH,
      maxlength: NAME_MAX_LENGTH,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: DESCRIPTION_MIN_LENGTH,
      maxlength: DESCRIPTION_MAX_LENGTH,
    },
    technologies: {
      type: [{ type: String, trim: true, minlength: 1, maxlength: TECHNOLOGY_MAX_LENGTH }],
      default: [],
      validate: {
        validator: (technologies: string[]) => technologies.length <= MAX_TECHNOLOGIES,
        message: `A project can have up to ${MAX_TECHNOLOGIES} technologies`,
      },
    },
    websiteUrl: {
      type: String,
      trim: true,
      maxlength: WEBSITE_URL_MAX_LENGTH,
      // An empty box in the form means "no website", so we save nothing instead of an empty text.
      set: (value: string) => (value.trim() === "" ? undefined : value),
      validate: { validator: isHttpUrl, message: "Must be an http or https URL" },
    },
    icon: { type: String, enum: PROJECT_ICONS },
    environments: {
      type: [environmentSchema],
      default: [],
      validate: [
        {
          validator: (environments: unknown[]) => environments.length <= MAX_ENVIRONMENTS,
          message: `A project can have up to ${MAX_ENVIRONMENTS} environments`,
          type: "maxlength",
        },
        { validator: hasUniqueNames, message: "Environment names must be unique" },
      ],
    },
    // The last BUG number given out. It only goes up, so a deleted bug's number is never reused.
    incidentCounter: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: withPublicId,
    },
  },
);

// Two projects can't share a name, and capital letters don't count ("Shop" and "shop" are the same).
projectSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
projectSchema.index({ updatedAt: -1 });

export type Project = InferSchemaType<typeof projectSchema>;
export type ProjectDocument = HydratedDocument<Project>;

const ProjectModel = model("Project", projectSchema);

export default ProjectModel;
