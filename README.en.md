# Announcements board

[Українська](README.md) · English

REST API built with Node.js, Express and TypeScript. Prisma stores data in PostgreSQL. Anyone can browse announcements. Signed-in users can post announcements, and only the author can edit or delete them.

## Setup

You need Node.js 22.12+ or 24, npm and PostgreSQL. Create an empty database named `announcements`. Open the project folder from the `hw-3` branch or the extracted ZIP archive.

```bash
npm ci
cp .env.example .env
```

Set the following values in `.env` before starting the server.

- Set `DATABASE_URL` to your database connection string.
- Run `openssl rand -hex 32` to generate a key for `JWT_SECRET`.
- List the allowed client origins in `ALLOWED_ORIGINS`, separated by commas. The example values work for local development.
- To upload photos, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` using your Cloudinary account details.

```bash
npx prisma migrate deploy
npm run prisma:generate
npm start
```

Open [Swagger UI](http://localhost:3000/api-docs/). Run `npm run dev` to restart the server automatically when files change, or `npm run typecheck` to check TypeScript types.

Run `npm test` to start Vitest or `npm test -- --run` to run the tests once.

## Authentication

Register via `POST /auth/register` or sign in via `POST /auth/login`. In Swagger, click **Authorize** and paste the value of `accessToken`. In other clients, send the `Authorization: Bearer <accessToken>` header.

Access tokens expire after 15 minutes and refresh tokens after 7 days. Send `{"refreshToken":"<refreshToken>"}` to `POST /auth/refresh` and save both new tokens. Refreshing, signing in again or signing out invalidates the previous refresh token.

All `/auth` routes share a limit of 10 requests per IP address every 15 minutes. Further requests during that window return `429`.

## Announcements with photos

In Swagger, open `POST /announcements`, click **Try it out** and select `multipart/form-data`. Enter a `title` (5–50 characters), a `description` (at least 10 characters), a `price` (greater than zero) and a `category` (`sale`, `service`, `job` or `other`). Optionally, choose a photo in the `image` field and click **Execute**.

The server uploads the photo to Cloudinary and stores only its URL in `imageUrl`. Use `PATCH /announcements/:id` to replace just the photo. Updating other fields without a file keeps the existing photo. Both routes also accept JSON without a file.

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
