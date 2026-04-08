# node-prod-app

A medium-sized, production-ready REST API built with Node.js, Express, and PostgreSQL.

## Stack

| Concern | Tool |
|---|---|
| Framework | Express 4 |
| Database | PostgreSQL 16 via `pg` pool |
| Logging | Pino (structured JSON in prod, pretty in dev) |
| Validation | Joi |
| Security | Helmet + express-rate-limit |
| Containers | Docker (multi-stage) + Docker Compose |
| Testing | Jest + Supertest |
| Migrations | Custom SQL runner (no ORM) |

## Project structure

```
src/
├── config/
│   ├── env.js          # All env vars validated in one place
│   ├── logger.js       # Pino logger singleton
│   └── database.js     # pg Pool with query/transaction helpers
├── db/
│   ├── migrate.js      # Migration runner
│   └── migrations/     # Plain SQL files, run in order
├── middleware/
│   ├── errorHandler.js # AppError classes + global handler
│   └── validate.js     # Joi middleware factory
├── routes/
│   └── users.js        # Route definitions + Joi schemas
├── controllers/
│   ├── userController.js
│   └── postController.js
├── services/
│   ├── userService.js  # All DB queries live here
│   └── postService.js
├── app.js              # Express app factory (testable)
└── server.js           # Entry point + graceful shutdown
tests/
└── users.test.js       # Integration tests against real DB
```

## Quick start

### Option A — Docker (recommended)

```bash
cp .env.example .env          # tweak values if needed
docker compose up --build
```

The API will be available at `http://localhost:3000`.  
Migrations run automatically before the app starts.

### Option B — Local (requires Postgres running)

```bash
cp .env.example .env          # set DB_* vars to your local Postgres
npm install
npm run migrate
npm run dev
```

## API

### Health
```
GET /health
```

### Users
```
GET    /api/v1/users              # list (supports ?limit=&offset=)
POST   /api/v1/users              # create
GET    /api/v1/users/:id          # get one
PATCH  /api/v1/users/:id          # partial update
DELETE /api/v1/users/:id          # delete
```

### Posts (nested under user)
```
GET    /api/v1/users/:userId/posts        # list user's posts
POST   /api/v1/users/:userId/posts        # create post
DELETE /api/v1/users/:userId/posts/:id    # delete post
```

### Example request
```bash
# Create a user
curl -X POST http://localhost:3000/api/v1/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Alice","email":"alice@example.com"}'

# Create a post for that user
curl -X POST http://localhost:3000/api/v1/users/<USER_ID>/posts \
  -H 'Content-Type: application/json' \
  -d '{"title":"Hello","body":"My first post"}'
```

## Running tests

Tests run against a real (test) database.

```bash
# Via Docker (isolated, recommended for CI)
docker compose -f docker-compose.test.yml up --abort-on-container-exit

# Locally (requires a running Postgres with prodapp_test DB)
npm test
npm run test:coverage
```

## Production considerations covered

- **Multi-stage Docker build** — final image has no devDependencies, runs as non-root user
- **Graceful shutdown** — drains connections on SIGTERM/SIGINT, force-exits after 10 s
- **Structured logging** — JSON logs in production for log aggregators (Datadog, CloudWatch)
- **Global error handler** — separates operational errors from bugs, never leaks stack traces in prod
- **Database transactions** — `withTransaction()` helper for atomic operations
- **SQL migrations** — versioned, idempotent, tracked in `_migrations` table
- **Input validation** — all inputs validated and sanitized via Joi before touching the DB
- **Rate limiting** — per-IP rate limit with standard RateLimit headers
- **Security headers** — Helmet sets CSP, HSTS, X-Frame-Options, etc.
- **Health check** — `/health` endpoint verified by Docker and load balancers
- **Connection pooling** — pg pool with configurable min/max connections
- **No ORM** — plain parameterised SQL; no magic, no N+1 surprises
