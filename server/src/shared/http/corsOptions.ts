import type { CorsOptions } from "cors";

// Exact-match allowlist: other origins get no CORS headers. It limits browsers only,
// so it is no substitute for authentication.
export const createCorsOptions = (allowedOrigins: readonly string[]): CorsOptions => ({
  origin: (origin, callback) => {
    // No Origin header means a same-origin or non-browser request; CORS does not apply.
    callback(null, origin === undefined || allowedOrigins.includes(origin));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"],
  maxAge: 600,
});
