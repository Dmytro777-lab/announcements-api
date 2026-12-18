# Дошка оголошень

Українська · [English](README.en.md)

REST API на Node.js, Express і TypeScript. Дані зберігаються в PostgreSQL через Prisma. Переглядати оголошення можна без реєстрації. Створювати оголошення можуть авторизовані користувачі, а змінювати й видаляти їх може лише автор.

## Запуск

Потрібні Node.js 22.12+ або 24, npm і PostgreSQL. Створіть порожню базу даних `announcements`. Відкрийте папку проєкту з гілки `hw-3` або розпакованого архіву.

```bash
npm ci
cp .env.example .env
```

Заповніть `.env` перед запуском.

- У `DATABASE_URL` вкажіть рядок підключення до бази даних.
- Для `JWT_SECRET` згенеруйте ключ командою `openssl rand -hex 32`.
- У `ALLOWED_ORIGINS` перелічіть через кому дозволені адреси клієнтів. Для локального запуску можна залишити значення з прикладу.
- Для завантаження фото вкажіть `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` і `CLOUDINARY_API_SECRET` з облікового запису Cloudinary.

```bash
npx prisma migrate deploy
npm run prisma:generate
npm start
```

Відкрийте [Swagger UI](http://localhost:3000/api-docs/). Для запуску з автоматичним перезапуском використовуйте `npm run dev`, для перевірки типів — `npm run typecheck`.

Команда `npm test` запускає Vitest. Для одного запуску без відстеження змін виконайте `npm test -- --run`.

## Автентифікація

Зареєструйтеся через `POST /auth/register` або увійдіть через `POST /auth/login`. У Swagger натисніть **Authorize** і вставте значення `accessToken`. Для запитів з іншого клієнта передайте заголовок `Authorization: Bearer <accessToken>`.

Access token діє 15 хвилин, refresh token — 7 днів. Для оновлення надішліть `{"refreshToken":"<refreshToken>"}` на `POST /auth/refresh`. Збережіть обидва нові токени. Попередній refresh token після оновлення, повторного входу або виходу стає недійсним.

Для всіх маршрутів `/auth` діє спільний ліміт у 10 запитів з однієї IP-адреси за 15 хвилин. Після перевищення ліміту сервер повертає `429`.

## Оголошення з фото

У Swagger відкрийте `POST /announcements`, натисніть **Try it out** і виберіть `multipart/form-data`. Заповніть `title` (5–50 символів), `description` (від 10 символів), `price` (більше нуля) і `category` (`sale`, `service`, `job` або `other`). За бажанням додайте фото в поле `image` і натисніть **Execute**.

Сервер завантажує фото в Cloudinary та зберігає в базі лише посилання `imageUrl`. Через `PATCH /announcements/:id` можна замінити лише фото. Якщо змінити інші поля без файлу, попереднє фото збережеться. Обидва маршрути також приймають JSON без файлу.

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
