import { Schema, model } from "mongoose";
import type { HydratedDocument, InferSchemaType } from "mongoose";

export const API_KEY_NAME_MIN_LENGTH = 2;
export const API_KEY_NAME_MAX_LENGTH = 50;
export const API_KEY_PREFIX_LENGTH = 8;

const toPublic = (_doc: unknown, { _id, keyHash: _keyHash, ...rest }: { _id?: unknown; keyHash?: unknown }) => ({
  id: String(_id),
  ...rest,
});

const apiKeySchema = new Schema(
  {
    // The project is another module's data, so it is only an id here (no import from that module).
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: API_KEY_NAME_MIN_LENGTH,
      maxlength: API_KEY_NAME_MAX_LENGTH,
    },
    keyHash: { type: String, required: true, unique: true },
    keyPrefix: { type: String, required: true, trim: true, maxlength: API_KEY_PREFIX_LENGTH },
    lastUsedAt: { type: Date },
    revokedAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "apiKeys",
    toJSON: { versionKey: false, transform: toPublic },
  },
);

export type ApiKey = InferSchemaType<typeof apiKeySchema>;
export type ApiKeyDocument = HydratedDocument<ApiKey>;

const ApiKeyModel = model("ApiKey", apiKeySchema);

export default ApiKeyModel;
