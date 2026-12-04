# QuickDraw API Helper

Base URL (local): `http://localhost:5000`  
Authentication cookies are HTTP-only. Browser clients must send requests with credentials enabled (`fetch(..., { credentials: "include" })` or Axios `withCredentials: true`).

## Auth API

### Register

`POST /api/auth/register`

Request body:

```json
{
	"username": "ada",
	"password": "secure-password",
	"full_name": "Ada Lovelace",
	"email": "ada@example.com",
	"mobile_number": "+919876543210"
}
```

`mobile_number` is optional. `password` must contain at least 8 characters. On success, the API sets `access_token` and `refresh_token` HTTP-only cookies.

Success — `201`:

```json
{
	"message": "Registration successful",
	"user": {
		"user_id": 1,
		"username": "ada",
		"full_name": "Ada Lovelace",
		"email": "ada@example.com",
		"mobile_number": "+919876543210",
		"bio": null,
		"profile_image_url": null,
		"current_streak": 0,
		"longest_streak": 0,
		"rating": 0,
		"highest_rating": 0,
		"createdAt": "2026-12-02T00:00:00.000Z"
	}
}
```

Errors: `400` missing/invalid input, `409` duplicate username/email/mobile number, `500` server or auth configuration error.

### Login

`POST /api/auth/login`

Request body:

```json
{ "identifier": "ada@example.com", "password": "secure-password" }
```

`identifier` accepts either a username or email. Success — `200`:

```json
{
	"message": "Login successful",
	"user": {
		"user_id": 1,
		"username": "ada",
		"full_name": "Ada Lovelace",
		"email": "ada@example.com"
	}
}
```

The actual response includes the same complete safe user object as registration and sets both authentication cookies. Errors: `400`, `401` invalid credentials, `500`.

### Refresh session

`POST /api/auth/refresh`

No request body. Send the `refresh_token` cookie. The token is revoked and replaced on every successful request.

Success — `200`:

```json
{
	"message": "Session refreshed",
	"user": {
		"user_id": 1,
		"username": "ada",
		"full_name": "Ada Lovelace",
		"email": "ada@example.com"
	}
}
```

Errors: `401` missing, invalid, revoked, or expired refresh token; `500`.

### Current user

`GET /api/auth/me`

No request body. Send the `access_token` cookie.

Success — `200`:

```json
{
	"user": {
		"user_id": 1,
		"username": "ada",
		"full_name": "Ada Lovelace",
		"email": "ada@example.com"
	}
}
```

The full safe user object is returned. Errors: `401` missing, expired, invalid, or inactive session; `500`.

### Logout

`POST /api/auth/logout`

No request body. Send cookies when available. The current refresh token is revoked and both cookies are cleared.

Success — `200`:

```json
{ "message": "Logged out successfully" }
```

Error: `500`.

## Questions API

### Create a question

`POST /api/questions`

Request body:

```json
{
	"practice_database_id": 1,
	"title": "Patients admitted in 2024",
	"slug": "patients-admitted-in-2024",
	"description": "Return every patient admitted during 2024.",
	"difficulty": "EASY",
	"explanation": "Filter the admissions by their admission date.",
	"hints": "Use a date range in the WHERE clause.",
	"reference_query": "SELECT * FROM patients WHERE admitted_at >= '2024-01-01' AND admitted_at < '2025-01-01'",
	"evaluation_type": "ORDERED",
	"time_limit_ms": 1000,
	"memory_limit_ms": 65536,
	"rating": 0
}
```

Required fields are every field shown above except `rating`, which defaults to `0`. `practice_database_id` must be `1` (`hospital`), `2` (`ecommerce`), `3` (`company`), or `4` (`university`). `time_limit_ms` and `memory_limit_ms` must be positive integers. Before storing the question, the API executes `reference_query` against the selected practice database and stores the column names it returns as `expected_columns`; a client-supplied `expected_columns` value is optional and ignored, so the stored columns always match the reference query output.

Success — `201`:

```json
{
	"message": "Question created successfully",
	"question": {
		"id": 1,
		"practice_database_id": 1,
		"title": "Patients admitted in 2024",
		"slug": "patients-admitted-in-2024"
	}
}
```

Errors: `400` missing or invalid input, unsupported database, or an invalid reference query; `409` duplicate slug; `500` server error.

### List questions

`GET /api/questions`

Success — `200`:

```json
{
	"questions": [
		{
			"id": 1,
			"title": "Patients admitted in 2024",
			"slug": "patients-admitted-in-2024",
			"difficulty": "EASY",
			"rating": 0,
			"practice_database_id": 1
		}
	]
}
```

Questions are sorted newest first. Error: `500`.

### Get a question

`GET /api/questions/slug/:slug`

The response returns the complete question except `reference_query`.

Success — `200`:

```json
{
	"question": {
		"id": 1,
		"practice_database_id": 1,
		"title": "Patients admitted in 2024",
		"slug": "patients-admitted-in-2024",
		"description": "Return every patient admitted during 2024.",
		"difficulty": "EASY",
		"explanation": "Filter the admissions by their admission date.",
		"hints": "Use a date range in the WHERE clause.",
		"rating": 0,
		"evaluation_type": "ORDERED",
		"expected_columns": "id,name,admitted_at",
		"time_limit_ms": 1000,
		"memory_limit_ms": 65536
	}
}
```

Errors: `404` question not found; `500` server error.

### Submit a solution

`POST /api/questions/:id/submissions`

Request body:

```json
{
	"user_id": 1,
	"submitted_query": "SELECT * FROM patients WHERE admitted_at >= '2024-01-01' AND admitted_at < '2025-01-01'"
}
```

`user_id` must be a positive integer and `submitted_query` must be a non-empty string. The response persists the submission and includes the SQL execution outcome. A successful equivalent query has a submission status of `ACCEPTED`; a successfully run but non-equivalent query has `WRONG_ANSWER`.

Success — `201`:

```json
{
	"submission": {
		"id": 1,
		"user_id": 1,
		"question_id": 1,
		"status": "ACCEPTED"
	},
	"outcome": {
		"status": "SUCCESS",
		"result": [],
		"executionTimeMs": 12,
		"evaluation": { "accepted": true }
	}
}
```

Errors: `400` invalid request; `404` question not found; `422` unsupported question database or invalid stored reference query; `500` server error.

## SQL Execution API

### Execute a query

`POST /api/sql/execute`

Request body:

```json
{
	"databaseName": "hospital",
	"query": "SELECT * FROM patients LIMIT 10",
	"params": [],
	"timeoutMs": 1000
}
```

`params` defaults to `[]`; `timeoutMs` is optional. The response always includes a `status`, `result`, and `executionTimeMs`.

Success — `200`:

```json
{
	"status": "SUCCESS",
	"result": [],
	"executionTimeMs": 12
}
```

Client errors — `400`: `VALIDATION_ERROR`, `SYNTAX_ERROR`, or `TIME_LIMIT_EXCEEDED`.

Server error — `500`: `RUNTIME_ERROR`.

## Practice Question API

Read-only schema access for the practice databases, useful for rendering a schema browser next to the SQL editor. `{dbname}` is one of `hospital`, `ecommerce`, `company`, or `university`; the SQL engine aliases (`HOSPITAL_DB`, `ECOMMERCE_DB`, `COMPANY_DB`, `UNIVERSITY_DB`) are accepted too.

### Fetch tables

`GET /api/tables/{dbname}`

No request body. Returns the base tables in the database's `public` schema, sorted by name.

Success — `200`:

```json
{
	"database": "hospital",
	"tables": ["admissions", "departments", "patients"]
}
```

Errors: `400` unsupported practice database (`supported_databases` lists the valid names); `500` the practice database could not be read.

### Fetch table rows

`GET /api/table_row/{dbname}?table={table}&limit=50&offset=0`

Query parameters:

- `table` (required): name of the table to read.
- `limit`: number of rows to return, `1`–`200`, defaults to `50`.
- `offset`: number of rows to skip, defaults to `0`.

The table must exist in the practice database; the endpoint only reads tables listed by `GET /api/tables/{dbname}`.

Success — `200`:

```json
{
	"database": "hospital",
	"table": "patients",
	"columns": ["patient_id", "full_name", "admitted_at"],
	"rows": [
		{ "patient_id": 1, "full_name": "Ada Lovelace", "admitted_at": "2024-03-01T00:00:00.000Z" }
	],
	"rowCount": 1,
	"executionTimeMs": 6
}
```

Errors: `400` unsupported practice database, missing or invalid `table`, or invalid `limit`/`offset`; `404` table not found; `500` the practice database could not be read.

## Required environment variables

```env
DATABASE_URL=postgresql://...
JWT_SECRET=use-a-long-random-secret
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=7
ACCESS_TOKEN_MAX_AGE_MS=900000
CLIENT_URL=http://localhost:5173
```

`JWT_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_DAYS`, and `ACCESS_TOKEN_MAX_AGE_MS` have safe development defaults. `JWT_SECRET` is required.
