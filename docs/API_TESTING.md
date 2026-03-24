# API Testing Guide

Understand and validate every Notes API endpoint using Postman or curl. All examples assume the backend runs from the `backend/` directory at `http://localhost:3000`.

## Base URL

```
http://<HOST>:<PORT>/api
```

Example: `http://localhost:3000/api` when running `npm start` inside `backend/`, or `https://notes.yourdomain.com/api` in production.

## Common Headers

- `Content-Type: application/json`
- `Accept: application/json`

## Endpoints

### 1. GET /api/notes — List All Notes

- **Method**: GET
- **URL**: `/api/notes`
- **Headers**: `Accept: application/json`
- **Request Body**: none
- **Responses**:
  - `200 OK`: returns array of notes
  - `500 Internal Server Error`: database error
- **Example Response**
  ```json
  [
    {
      "id": 3,
      "judul": "Daily reflection",
      "isi": "Remember to back up the database",
      "tanggal_dibuat": "2026-03-01T14:23:11.000Z"
    }
  ]
  ```
- **curl**
  ```bash
  curl -X GET http://localhost:3000/api/notes
  ```

### 2. GET /api/notes/:id — Get Single Note

- **Method**: GET
- **URL**: `/api/notes/1`
- **Headers**: `Accept: application/json`
- **Responses**:
  - `200 OK`: returns note object
  - `404 Not Found`: note does not exist
  - `500 Internal Server Error`: DB error
- **Example Response**
  ```json
  {
    "id": 1,
    "judul": "SQL reminder",
    "isi": "Run migrations before pushing",
    "tanggal_dibuat": "2026-02-25T07:00:00.000Z"
  }
  ```
- **curl**
  ```bash
  curl -X GET http://localhost:3000/api/notes/1
  ```

### 3. POST /api/notes — Create Note

- **Method**: POST
- **URL**: `/api/notes`
- **Headers**: `Content-Type: application/json`
- **Request Body**
  ```json
  {
    "judul": "Exam prep",
    "isi": "Review Cloud SQL backup steps"
  }
  ```
- **Responses**:
  - `201 Created`: returns created note
  - `400 Bad Request`: missing `judul`
  - `500 Internal Server Error`: DB error
- **Example Response**
  ```json
  {
    "id": 5,
    "judul": "Exam prep",
    "isi": "Review Cloud SQL backup steps",
    "tanggal_dibuat": "2026-03-15T09:40:00.000Z"
  }
  ```
- **curl**
  ```bash
  curl -X POST http://localhost:3000/api/notes \
    -H "Content-Type: application/json" \
    -d '{"judul":"Exam prep","isi":"Review Cloud SQL backup steps"}'
  ```

### 4. PUT /api/notes/:id — Update Note

- **Method**: PUT
- **URL**: `/api/notes/5`
- **Headers**: `Content-Type: application/json`
- **Request Body**
  ```json
  {
    "judul": "Exam prep (updated)",
    "isi": "Include API testing section"
  }
  ```
- **Responses**:
  - `200 OK`: returns updated note
  - `400 Bad Request`: missing `judul`
  - `404 Not Found`: note ID invalid
  - `500 Internal Server Error`: DB error
- **Example Response**
  ```json
  {
    "id": 5,
    "judul": "Exam prep (updated)",
    "isi": "Include API testing section",
    "tanggal_dibuat": "2026-03-15T09:40:00.000Z"
  }
  ```
- **curl**
  ```bash
  curl -X PUT http://localhost:3000/api/notes/5 \
    -H "Content-Type: application/json" \
    -d '{"judul":"Exam prep (updated)","isi":"Include API testing section"}'
  ```

### 5. DELETE /api/notes/:id — Remove Note

- **Method**: DELETE
- **URL**: `/api/notes/5`
- **Responses**:
  - `200 OK`: `{ "message": "Note deleted successfully" }`
  - `404 Not Found`: invalid ID
  - `500 Internal Server Error`: DB error
- **curl**
  ```bash
  curl -X DELETE http://localhost:3000/api/notes/5
  ```

## Postman Collection Setup

1. Open Postman → `Import` → `Raw text` → paste each curl command or JSON collection.
2. Create an environment with variables:
   - `baseUrl`: `http://localhost:3000`
   - `noteId`: dynamic ID used in single-note requests
3. For POST response, save the returned `id` into `noteId` using `Tests` tab:
   ```javascript
   const data = pm.response.json();
   pm.environment.set('noteId', data.id);
   ```
4. Configure other requests to use `{{baseUrl}}/api/notes/{{noteId}}`.

## Testing Scenarios

| Scenario | Steps | Expected Result |
| --- | --- | --- |
| Empty database | Clear table, call GET `/api/notes` | Returns `[]` with 200 |
| Create note | POST with valid payload | 201 with note object |
| Missing title | POST/PUT with empty `judul` | 400 and `{ "error": "Title (judul) is required" }` |
| Invalid ID | GET/PUT/DELETE with non-existing ID | 404 error message |
| Database offline | Stop MySQL, call any endpoint | 500 with `Failed to ...` message |

Document results in lab report screenshots if required by the course.
