import type { ErrorRequestHandler, Request, Response } from "express";

// Runs inside the router: outside it, req.baseUrl no longer has the "/api/demo" prefix.
export const saveRouteTemplate: ErrorRequestHandler = (err, req, res, next) => {
  if (req.route) res.locals.routeTemplate = `${req.baseUrl}${req.route.path}`;
  next(err);
};

export const getEndpoint = (req: Request, res: Response): string => res.locals.routeTemplate ?? req.path;
