# Interview Trainer Backend (hw4)

Backend тренажёра для подготовки к техническому собеседованию: пользователь выбирает
тему и уровень, система выдаёт случайный вопрос с вариантами ответа и сохраняет ответ.
PostgreSQL — основной источник данных (вопросы, варианты, ответы), MongoDB — журнал событий.

## Стек

- Node.js 24 + TypeScript (нативный `--experimental-strip-types`)
- Express 5, Drizzle ORM + drizzle-kit, pg (node-postgres), mongoose
- PostgreSQL 18 + MongoDB 7 в podman (`compose.yaml`)
- Jest (unit + integration)

## Запуск

1. Поднять базы:

   ```bash
   podman machine start   # если требуется (WSL)
   podman compose up -d
   ```

2. Установить зависимости:

   ```bash
   npm install
   ```

3. Настроить окружение (`.env` в git не попадает — он в `.gitignore`):

   ```bash
   cp .env.example .env   # DATABASE_URL, MONGO_URL, PORT
   ```

4. Сгенерировать и применить миграции, заполнить начальные данные:

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Запустить сервер:

   ```bash
   npm run start:trainer   # http://127.0.0.1:3002
   ```

6. Тесты (integration-тесты требуют поднятых БД):

   ```bash
   npm test
   ```

## API

| Метод | Путь | Описание |
|---|---|---|
| GET | `/topics` | список тем `[{ "slug", "name" }]` |
| GET | `/questions/random?topic=<slug>&level=<junior\|middle\|senior>` | случайный активный вопрос с перемешанными вариантами (без признака правильного) |
| POST | `/attempts` | сохранить ответ; тело `{ questionId, selectedOptionId, userName, timeSpentMs? }` → `{ correct, correctOptionId, explanation }` |
| POST | `/questions/:id/skip` | пропустить вопрос; тело `{ userName }` → 204 (без тела) |

Формат ошибок: `{ "error": "<сообщение>" }` со статусом 400 / 404 / 500.

## Структура

- `src/schema.ts` — Drizzle-схема (enum `question_level` + 4 таблицы)
- `src/db.ts` — pg Pool + drizzle
- `src/{topics,questions,attempts}/*.repository.ts` — доступ к данным
- `src/routes/*` — HTTP-роуты
- `src/mongo/` — подключение и модель журнала событий `events`
- `src/trainerApp.ts` / `src/trainerServer.ts` — фабрика приложения и entrypoint
- `drizzle/` — SQL-миграции (генерирует `drizzle-kit generate`)
