# Announcements board

[Українська](README.md) · English

REST API built with Node.js, Express and TypeScript. Prisma stores data in PostgreSQL. Anyone can browse announcements. Signed-in users can post announcements, and only the author can edit or delete them.

## Setup

You need Node.js 22.12+ or 24, npm and PostgreSQL. Create an empty database named `announcements`.

```bash
npm ci
cp .env.example .env
```

In `.env`, set `DATABASE_URL` to your database connection string and `JWT_SECRET` to a secret key. Run `openssl rand -hex 32` to generate a key and copy the output into `JWT_SECRET`.

```bash
npx prisma migrate deploy
npm run prisma:generate
npm start
```

Open [Swagger UI](http://localhost:3000/api-docs/). Run `npm run dev` to restart the server automatically when files change, or `npm run typecheck` to check TypeScript types.

## Authentication

Register via `POST /auth/register` or sign in via `POST /auth/login`. In Swagger, click **Authorize** and paste the value of `accessToken`. In other clients, send the `Authorization: Bearer <accessToken>` header.

Access tokens expire after 15 minutes and refresh tokens after 7 days. Send `{"refreshToken":"<refreshToken>"}` to `POST /auth/refresh` and save both new tokens. Refreshing, signing in again or signing out invalidates the previous refresh token.

## Routes

| Method and path | Action | Access |
| --- | --- | --- |
| `POST /auth/register` | Register with username, email, password and name | Public |
| `POST /auth/login` | Sign in with username and password | Public |
| `POST /auth/refresh` | Renew the token pair | Refresh token in the request body |
| `POST /auth/logout` | Sign out | Signed in |
| `GET /auth/me` | Get your profile | Signed in |
| `GET /announcements` | List announcements | Public |
| `GET /announcements/:id` | Get an announcement and its author | Public |
| `POST /announcements` | Create an announcement | Signed in |
| `PATCH /announcements/:id` | Update one or more fields | Author |
| `DELETE /announcements/:id` | Delete an announcement | Author |

`GET /announcements?search=ноутбук&sort=oldest&page=2` returns the second page of matching announcements, oldest first. Title search is case-insensitive. By default, the server returns the first page of up to 10 announcements, newest first.
