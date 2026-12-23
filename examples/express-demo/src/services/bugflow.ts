import { config } from "../config.js";

export interface ErrorContext {
  endpoint?: string;
  method?: string;
  statusCode?: number;
}

// Basic report only. Stack traces and more details come after sensitive data filtering is defined.
// It never throws, so reporting cannot break the app.
export const reportError = async (error: unknown, context: ErrorContext = {}): Promise<boolean> => {
  const err = error instanceof Error ? error : new Error(String(error));
  try {
    const response = await fetch(`${config.bugflowUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": config.bugflowApiKey },
      body: JSON.stringify({
        type: "error",
        message: err.message || "Unknown error",
        errorName: err.name,
        environment: config.environment,
        service: config.serviceName,
        ...context,
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.warn("[bugflow] Event rejected:", response.status);
    return response.ok;
  } catch {
    console.warn("[bugflow] Reporting failed");
    return false;
  }
};
