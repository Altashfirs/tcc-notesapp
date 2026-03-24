# Notes Application

Cloud Computing course project that demonstrates a full-stack notes manager built with Express.js, MySQL2, and vanilla JavaScript. Students can create, read, update, and delete notes stored in a MySQL database while interacting through a lightweight frontend that can be served by the backend or deployed separately.

## Features

- RESTful API built with Express.js
- MySQL persistence using mysql2 connection pool
- Static frontend in `/frontend` that talks to the API via fetch
- Health check endpoint for uptime monitoring
- Environment-based configuration via `.env`

## Prerequisites

- **Node.js**: v18 LTS or newer
- **npm**: bundled with Node.js 18
- **MySQL Server**: v8.0+
- **Git**: latest stable release

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/NotesAPP.git
   cd NotesAPP
   ```
2. **Backend setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```
   Edit `backend/.env` with your local MySQL credentials and preferred port.
3. **Create database and table**
   ```bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS notesapp;"
   mysql -u root -p notesapp < backend/database/schema.sql
   ```
4. **Frontend files**
   The static frontend lives in `frontend/` and can be served by the backend or deployed to any static host.

## Running the App

**Backend**
```bash
cd backend
npm start
```

- Backend API: `http://localhost:3000/api/notes`
- Frontend UI (served by backend): open `http://localhost:3000` in the browser

Use `npm run dev` inside `backend/` for automatic restarts during development (requires nodemon).

**Frontend**

- The backend serves `frontend/` via `express.static` by default.
- You can also deploy `frontend/` independently to static hosting. Point API calls to your backend URL.

## Project Structure

```
NotesAPP/
├─ backend/
│  ├─ src/
│  │  ├─ config/
│  │  │  └─ database.js
│  │  ├─ routes/
│  │  │  └─ notes.js
│  │  └─ server.js
│  ├─ database/
│  │  └─ schema.sql
│  ├─ .env.example
│  ├─ package.json
│  └─ ...
├─ frontend/
│  ├─ index.html
│  ├─ styles.css
│  └─ app.js
├─ docs/
│  ├─ MIGRATION.md
│  ├─ API_TESTING.md
│  ├─ GCP_DEPLOYMENT.md
│  └─ VM_DEPLOYMENT.md
└─ README.md
```

## Technology Stack

- Node.js + Express.js
- mysql2 driver (promise API)
- Vanilla JavaScript + HTML + CSS
- dotenv for configuration
- npm scripts for lifecycle management

## Troubleshooting

| Issue | Cause | Fix |
| --- | --- | --- |
| `EADDRINUSE: port 3000` | Another process is running on the same port | Stop the conflicting app or change `PORT` in `.env` |
| `ER_ACCESS_DENIED_ERROR` | Wrong MySQL credentials | Verify `DB_USER`, `DB_PASSWORD`, and ensure the user has permissions |
| API returns 500 | Database not running or table missing | Start MySQL service and re-run `backend/database/schema.sql` |
| Frontend cannot reach API | Different host/port or CORS issue | Update fetch base URL and ensure server CORS middleware is enabled |

Need more? Check `docs/` for migration, testing, and deployment guides. Frontend and backend can be deployed together or independently depending on your target platform.
