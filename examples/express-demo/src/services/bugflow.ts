import { config } from "../config.js";

export interface ReportContext {
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number;
}

// Reporting must never break the demo app, so this function never throws.
export const reportError = async (error: unknown, context: ReportContext = {}): Promise<boolean> => {
  if (!config.bugflowApiKey || config.bugflowApiKey === "YOUR_API_KEY") {
    console.warn("[bugflow] No real BUGFLOW_API_KEY in .env, error not sent");
    return false;
  }
  const err = error instanceof Error ? error : new Error(String(error));
  try {
    const response = await fetch(`${config.bugflowUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": config.bugflowApiKey },
      body: JSON.stringify({
        type: "error",
        message: err.message || "Unknown error",
        errorName: err.name,
        stackTrace: err.stack,
        environment: config.environment,
        service: config.serviceName,
        appVersion: config.appVersion,
        timestamp: new Date().toISOString(),
        ...context,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.warn(`[bugflow] Server answered ${response.status}`);
    else console.log(`[bugflow] Reported: ${err.message}`);
    return response.ok;
  } catch (sendError) {
    console.warn("[bugflow] Could not reach BugFlow:", (sendError as Error).message);
    return false;
  }
};
