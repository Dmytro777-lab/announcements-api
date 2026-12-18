import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { loginSchema, refreshSchema, registerSchema } from "./validators/auth.validator.ts";
import {
  announcementSchema,
  paramsSchema,
  querySchema,
  updateSchema,
} from "./validators/announcements.validator.ts";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const security = [{ bearerAuth: [] }];
const user = z.object({
  id: z.int(),
  username: z.string(),
  email: z.email(),
  name: z.string(),
});
const tokens = z.object({ accessToken: z.string(), refreshToken: z.string() });
const session = tokens.extend({ user });
const announcement = announcementSchema.extend({
  id: z.int(),
  imageUrl: z.url().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  user,
});
const list = z.object({
  data: z.array(announcement),
  pagination: z.object({
    total: z.int(),
    page: z.int(),
    totalPages: z.int(),
    perPage: z.literal(10),
  }),
});

function json(schema: z.ZodType) {
  return { content: { "application/json": { schema } } };
}

const image = z.string().openapi({ type: "string", format: "binary" }).optional();
const form = announcementSchema.extend({ image });

function announcementBody(schema: z.ZodType, multipart: z.ZodType) {
  return {
    required: true,
    content: {
      "multipart/form-data": { schema: multipart },
      "application/json": { schema },
    },
  };
}

const tooMany = { description: "Too many requests, please try again later" };
const invalid = { description: "Validation failed" };
const unauthorized = { description: "Unauthorized" };
const denied = { description: "Access denied" };
const missing = { description: "Announcement not found" };

registry.registerPath({
  method: "post",
  path: "/auth/register",
  tags: ["Auth"],
  summary: "Register a user",
  request: { body: { required: true, ...json(registerSchema) } },
  responses: {
    201: { description: "Registered", ...json(session) },
    400: invalid,
    409: { description: "Username or email already taken" },
    429: tooMany,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["Auth"],
  summary: "Sign in with username and password",
  request: { body: { required: true, ...json(loginSchema) } },
  responses: {
    200: { description: "Signed in", ...json(session) },
    400: invalid,
    401: { description: "Invalid credentials" },
    429: tooMany,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  tags: ["Auth"],
  summary: "Exchange a refresh token for a new token pair",
  request: { body: { required: true, ...json(refreshSchema) } },
  responses: {
    200: { description: "Tokens renewed", ...json(tokens) },
    401: { description: "Invalid refresh token" },
    429: tooMany,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  tags: ["Auth"],
  summary: "Revoke the current user's refresh token",
  security,
  responses: { 204: { description: "Signed out" }, 401: unauthorized, 429: tooMany },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["Auth"],
  summary: "Get the current user",
  security,
  responses: {
    200: { description: "Profile", ...json(user.extend({ createdAt: z.iso.datetime() })) },
    401: unauthorized,
    429: tooMany,
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Search titles and sort announcements by date, 10 per page",
  request: { query: querySchema },
  responses: {
    200: { description: "Announcements", ...json(list) },
    400: invalid,
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Get an announcement with its author",
  request: { params: paramsSchema },
  responses: {
    200: { description: "Announcement", ...json(announcement) },
    400: invalid,
    404: missing,
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Create an announcement with an optional image",
  security,
  request: { body: announcementBody(announcementSchema, form) },
  responses: {
    201: { description: "Created", ...json(announcement) },
    400: invalid,
    401: unauthorized,
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Update at least one field or upload a new image",
  security,
  request: { params: paramsSchema, body: announcementBody(updateSchema, form.partial()) },
  responses: {
    200: { description: "Updated", ...json(announcement) },
    400: invalid,
    401: unauthorized,
    403: denied,
    404: missing,
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Delete your announcement",
  security,
  request: { params: paramsSchema },
  responses: {
    204: { description: "Deleted" },
    400: invalid,
    401: unauthorized,
    403: denied,
    404: missing,
  },
});

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Announcements API",
      version: "1.0.0",
    },
    servers: [{ url: "/" }],
  });
}
