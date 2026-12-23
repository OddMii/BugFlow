import { z } from "zod";
import { EVENT_MESSAGE_MAX_LENGTH } from "./events.model";
import { EVENT_TYPES } from "./events.types";

const optionalText = (max: number) => z.string().trim().max(max).optional();

// Only type and message are required.
export const createEventBody = z.object({
  type: z.enum(EVENT_TYPES),
  message: z.string().trim().min(1).max(EVENT_MESSAGE_MAX_LENGTH),
  errorName: optionalText(200),
  stackTrace: optionalText(20000),
  environment: optionalText(100),
  service: optionalText(200),
  endpoint: optionalText(2000),
  method: optionalText(20),
  statusCode: z.number().int().min(100).max(599).optional(),
  responseTime: z.number().min(0).optional(),
  appVersion: optionalText(100),
  // Kept as the ISO text; Mongoose turns it into a Date when it saves.
  timestamp: z.iso.datetime({ offset: true }).optional(),
});
