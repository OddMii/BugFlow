import { rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";
import { TooManyRequestsError } from "./httpErrors";

export interface LimiterOptions {
  limit: number;
  windowMs: number;
}

export const EVENT_IP_LIMIT: LimiterOptions = { limit: 300, windowMs: 60 * 1000 };
export const EVENT_KEY_LIMIT: LimiterOptions = { limit: 100, windowMs: 60 * 1000 };

// Passes the error on, so errorHandler answers in the same shape as every other error.
const base = ({ limit, windowMs }: LimiterOptions) => ({
  windowMs,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  handler: ((_req, _res, next) => next(new TooManyRequestsError())) satisfies RequestHandler,
});

// Per IP address. It runs before the key check, so guessed keys are limited too.
export const createEventIpLimiter = (options: LimiterOptions = EVENT_IP_LIMIT): RequestHandler => rateLimit(base(options));

// Per API key. It must run after requireApiKey, which sets req.integration.
export const createEventKeyLimiter = (options: LimiterOptions = EVENT_KEY_LIMIT): RequestHandler =>
  rateLimit({
    ...base(options),
    keyGenerator: (req) => {
      if (!req.integration) throw new Error("Key limiter must run after requireApiKey");
      return req.integration.id;
    },
  });
