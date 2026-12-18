import type { RequestHandler } from "express";
import { z } from "zod";

function validate(source: "body" | "params" | "query", schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      res.status(400).json({
        error: "Validation failed",
        details: result.error.issues.map(({ path, message }) => ({
          field: path.join(".") || source,
          message,
        })),
      });
      return;
    }

    res.locals[source] = result.data;
    next();
  };
}

export const validateBody = (schema: z.ZodType) => validate("body", schema);
export const validateParams = (schema: z.ZodType) => validate("params", schema);
export const validateQuery = (schema: z.ZodType) => validate("query", schema);
