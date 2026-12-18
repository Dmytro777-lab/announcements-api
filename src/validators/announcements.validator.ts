import { z } from "zod";

export const announcementSchema = z.object({
  title: z.string().trim().min(5).max(50),
  description: z.string().trim().min(10),
  price: z.number().positive(),
  category: z.enum(["sale", "service", "job", "other"]),
});

export const updateSchema = announcementSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field",
);

export const paramsSchema = z.object({
  id: z.coerce.number().int().positive().max(2147483647),
});

export const querySchema = z.object({
  search: z.string().optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().positive().default(1),
});
