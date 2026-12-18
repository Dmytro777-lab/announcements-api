# Дошка оголошень

Українська · [English](README.en.md)

REST API на Node.js, Express і TypeScript. Дані зберігаються в PostgreSQL через Prisma. Переглядати оголошення можна без реєстрації. Створювати оголошення можуть авторизовані користувачі, а змінювати й видаляти їх може лише автор.

## Запуск

Потрібні Node.js 22.12+ або 24, npm і PostgreSQL. Створіть порожню базу даних `announcements`.

```bash
npm ci
cp .env.example .env
```

У `.env` вкажіть адресу бази у `DATABASE_URL` і секретний ключ у `JWT_SECRET`. Щоб згенерувати ключ, виконайте `openssl rand -hex 32` і скопіюйте результат у `JWT_SECRET`.

```bash
npx prisma migrate deploy
npm run prisma:generate
npm start
```

Відкрийте [Swagger UI](http://localhost:3000/api-docs/). Для запуску з автоматичним перезапуском використовуйте `npm run dev`, для перевірки типів — `npm run typecheck`.

## Автентифікація

Зареєструйтеся через `POST /auth/register` або увійдіть через `POST /auth/login`. У Swagger натисніть **Authorize** і вставте значення `accessToken`. Для запитів з іншого клієнта передайте заголовок `Authorization: Bearer <accessToken>`.

Access token діє 15 хвилин, refresh token — 7 днів. Для оновлення надішліть `{"refreshToken":"<refreshToken>"}` на `POST /auth/refresh`. Збережіть обидва нові токени. Попередній refresh token після оновлення, повторного входу або виходу стає недійсним.

## Маршрути

| Метод і шлях | Дія | Доступ |
| --- | --- | --- |
| `POST /auth/register` | Реєстрація за username, email, password і name | Усі |
| `POST /auth/login` | Вхід за username і password | Усі |
| `POST /auth/refresh` | Оновлення пари токенів | Refresh token у тілі запиту |
| `POST /auth/logout` | Вихід | Авторизовані |
| `GET /auth/me` | Власний профіль | Авторизовані |
| `GET /announcements` | Список оголошень | Усі |
| `GET /announcements/:id` | Оголошення з даними автора | Усі |
| `POST /announcements` | Створення оголошення | Авторизовані |
| `PATCH /announcements/:id` | Зміна одного чи кількох полів | Автор |
| `DELETE /announcements/:id` | Видалення оголошення | Автор |

Запит `GET /announcements?search=ноутбук&sort=oldest&page=2` повертає другу сторінку результатів, починаючи з найстаріших. Пошук за заголовком ігнорує регістр. За замовчуванням сервер повертає першу сторінку з 10 найновішими оголошеннями.
