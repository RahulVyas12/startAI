# StartAI – AI-Powered Startup Incubator Platform

A full-stack web application built with **React**, **Node.js/Express**, and **PostgreSQL**, with optional AI analysis via the Gemini or OpenAI API.

> Project by: Pathan Mohin (24SOEIT13016) & Vyas Rahul (24SOEIT13022)  
> RK University, Rajkot — B.Tech Information Technology, 7th Semester

---

## Project Structure

```
startAI/
├── client/          React frontend (Create React App)
│   └── src/
│       ├── api/         Axios instance + interceptors
│       ├── components/  Shared UI components + Layout
│       ├── context/     Auth context (JWT)
│       ├── layouts/     Role-based layouts
│       ├── pages/       All pages (auth, founder, mentor, investor, admin)
│       └── styles/      Global component CSS
└── server/          Node.js / Express backend
    ├── config/      DB connection, schema SQL, initDb
    ├── middleware/  JWT auth guard, file upload (multer)
    └── routes/      auth, startups, ideas, ai, tasks, documents,
                     mentors, investors, notifications, admin
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios, react-hot-toast |
| Backend | Node.js, Express 4, JWT (jsonwebtoken), bcryptjs |
| Database | PostgreSQL 14+ (14 tables, InnoDB-equivalent) |
| AI Service | Gemini API or OpenAI API (via server-side cURL/fetch) |
| File Upload | Multer (PDF, DOCX, PPTX, PNG, JPG — max 5 MB) |

---

## Database (14 Tables)

As designed in Chapter 5 of the project report:

| Table | Purpose |
|---|---|
| `users` | All users with role discriminator |
| `mentor_profiles` | 1:1 mentor extension |
| `investor_profiles` | 1:1 investor extension |
| `startups` | Founder's startup |
| `startup_ideas` | Problem / solution / target market |
| `ai_reports` | SWOT, BMC, Competitor, Health, Idea analysis |
| `tasks` | Work items with status & due date |
| `milestones` | Key progress targets |
| `documents` | Uploaded file metadata |
| `mentorship_requests` | Founder → Mentor requests |
| `mentor_feedback` | Mentor comments on accepted requests |
| `funding_requests` | Investor interest in a startup |
| `notifications` | In-app messages |
| `activity_logs` | Audit trail |

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- (Optional) Gemini API key or OpenAI API key

### 2. Database

Create the database in PostgreSQL:

```sql
CREATE DATABASE startai_db;
```

The server **auto-creates all tables** on first startup using `config/initDb.js`.  
It also seeds a default Admin account: `admin@startai.com` / `Admin@123`

### 3. Server Setup

```bash
cd server
# Copy and edit the env file
copy .env.example .env
# Edit .env — set your DATABASE_URL and optionally AI_API_KEY

npm install
npm run dev        # development (nodemon)
# or
npm start          # production
```

The server starts on **http://localhost:5000**

### 4. Client Setup

```bash
cd client
npm install
npm start          # starts on http://localhost:3000
```

The React app proxies `/api/*` to `http://localhost:5000`.

---

## Environment Variables (server/.env)

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/startai_db
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d

# AI Analysis — leave as placeholder to use mock responses
AI_API_KEY=your_gemini_or_openai_key_here
AI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent
AI_MODEL=gemini-pro

NODE_ENV=development
CLIENT_URL=http://localhost:3000
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880
```

> **If no AI API key is configured**, the system returns intelligent mock AI responses so all features work without an external API.

---

## User Roles

| Role | Access |
|---|---|
| **Founder** | Startup profile, ideas, AI analysis, tasks, milestones, documents, mentors, investors |
| **Mentor** | View requests, accept/reject, add feedback, manage profile |
| **Investor** | Discover & filter startups, show investment interest, manage profile |
| **Admin** | View all users & startups, delete records, view activity logs |

> Admin account is seeded automatically. Register as Founder, Mentor, or Investor through the public registration page.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register (Founder/Mentor/Investor) |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/auth/me` | 🔒 | Current user info |
| GET/POST | `/api/startups/my` | Founder | Startup profile |
| GET/POST/PUT/DELETE | `/api/ideas` | Founder | Idea management |
| POST | `/api/ai/analyze` | Founder | Run AI analysis |
| GET | `/api/ai/reports` | Founder | AI report history |
| GET/POST/PUT/DELETE | `/api/tasks` | Founder | Task management |
| GET/POST/PUT/DELETE | `/api/tasks/milestones` | Founder | Milestone management |
| POST | `/api/documents` | Founder | Upload document |
| GET | `/api/documents/download/:id` | 🔒 | Download document |
| GET | `/api/mentors` | Founder | List all mentors |
| POST | `/api/mentors/request` | Founder | Send mentorship request |
| GET | `/api/mentors/requests` | Mentor | View incoming requests |
| PUT | `/api/mentors/requests/:id` | Mentor | Accept/Reject request |
| POST | `/api/mentors/feedback/:req_id` | Mentor | Add feedback |
| GET | `/api/startups` | Investor/Admin | Browse/filter startups |
| POST | `/api/investors/interest` | Investor | Show investment interest |
| GET | `/api/notifications` | 🔒 | Get notifications |
| PUT | `/api/notifications/read-all` | 🔒 | Mark all read |
| GET | `/api/admin/stats` | Admin | Platform statistics |
| GET/DELETE | `/api/admin/users` | Admin | User management |
| GET/DELETE | `/api/admin/startups` | Admin | Startup management |
| GET | `/api/admin/logs` | Admin | Activity logs |

---

## Security Features

As documented in Chapter 6.3 of the project report:

- Passwords hashed with **bcryptjs** (12 salt rounds)
- **JWT** tokens for stateless authentication
- **Parameterized queries** (pg — no raw SQL concatenation)
- **Role guards** on every protected route
- **Ownership checks** on every resource access
- **CORS** restricted to client origin
- File uploads: type whitelist, 5 MB size limit, UUID-renamed files
- AI API key never exposed to the browser
- Activity logs for audit trail

---

## Running Both Together

Open two terminals:

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm start
```

Open **http://localhost:3000** in your browser.

---

## References

As listed in Chapter 10 of the project report:

1. Pressman R.S. & Maxim B.R. (2015) *Software Engineering: A Practitioner's Approach*, 8th Ed.
2. Sommerville I. (2016) *Software Engineering*, 10th Ed.
3. OWASP Foundation — Top Ten Web Application Security Risks
4. Google Gemini API Documentation — https://ai.google.dev/
5. OpenAI API Reference — https://platform.openai.com/docs/
