<<<<<<< HEAD
# AI-Powered IT Helpdesk Assistant

A complete, beginner-friendly full-stack **IT Helpdesk Assistant** web application built with **React (Vite + Tailwind CSS)**, **Node.js + Express**, **MongoDB Atlas**, **Redis**, **Google Gemini AI with Simple RAG**, **Jest + Supertest**, **GitHub Actions CI/CD**, and **Render** deployment configuration.

---

## Key Features

- **Role-Based Authentication (JWT):** Supports **Employee (`user`)**, **IT Support Agent (`agent`)**, and **Administrator (`admin`)** roles.
- **Complete Ticket Management (CRUD):** Create, view, search, filter, edit, delete, assign agents (Admin), and update ticket statuses/resolution notes (Agent/Admin).
- **Interactive Dashboards & Charts:** KPI cards (Total, Open, In Progress, Resolved), Ticket Priority bar chart, Ticket Status donut chart, and Recent Tickets table.
- **Simple RAG AI Troubleshooting Assistant:**
  1. Takes the user's technical question.
  2. Searches the local/MongoDB Knowledge Base using **TF-IDF + Cosine Similarity** (no complex vector DB required).
  3. Retrieves the **top 3** matching troubleshooting documents.
  4. Sends the question + retrieved documents to **Google Gemini API** to generate a clear, grounded, step-by-step response with source titles.
  5. If no relevant document matches, clearly informs the user instead of hallucinating.
  6. Includes a one-click **"Create Support Ticket"** button pre-filled from the AI chat.
- **Redis Caching:** Caches dashboard statistics, knowledge base searches, and AI responses with TTL expiration, automatically invalidates caches on ticket/KB updates, and gracefully degrades if Redis is unavailable.
- **Automated Testing:** Comprehensive Jest + Supertest test suite with `mongodb-memory-server` and mocked Gemini/Redis services.

---

## Project Structure & File Purpose Guide

```text
it-helpdesk-assistant/
├── .github/
│   └── workflows/
│       └── ci.yml                 # GitHub Actions CI/CD workflow (lint, Jest tests, coverage, frontend build)
├── backend/
│   ├── config/
│   │   ├── db.js                  # Connects Express backend to MongoDB Atlas via Mongoose
│   │   └── redis.js               # Initializes ioredis client with graceful fallback if Redis is down
│   ├── controllers/
│   │   ├── authController.js      # Handles user registration, login, /me profile, and listing IT agents
│   │   ├── ticketController.js    # Handles Ticket CRUD, status updates, agent assignment, and cache invalidation
│   │   ├── aiController.js        # Orchestrates RAG retrieval, Redis cache lookup, Gemini API call, and chat history
│   │   ├── knowledgeController.js # Handles Knowledge Base creation, listing, searching, and deletion
│   │   └── dashboardController.js # Aggregates ticket counts/charts and caches stats in Redis
│   ├── knowledge-base/
│   │   └── docs.json              # 10 built-in IT troubleshooting guides (Wi-Fi, Windows, Printer, VPN, etc.)
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT verification (`protect`) and role-based access (`authorize`)
│   │   ├── errorMiddleware.js     # 404 handler and centralized Mongoose/API error formatter
│   │   └── validateMiddleware.js  # Reusable required-fields request body validator
│   ├── models/
│   │   ├── User.js                # Mongoose schema for users/agents/admins with bcrypt password hashing
│   │   ├── Ticket.js              # Mongoose schema for support tickets with auto-generated TKT-XXXXXX ID
│   │   ├── KnowledgeBase.js       # Mongoose schema for troubleshooting articles and steps
│   │   └── ChatHistory.js         # Mongoose schema storing user AI questions, answers, and cited sources
│   ├── routes/
│   │   ├── auth.routes.js         # REST endpoints under /api/auth
│   │   ├── ticket.routes.js       # REST endpoints under /api/tickets
│   │   ├── ai.routes.js           # REST endpoints under /api/ai
│   │   ├── knowledge.routes.js    # REST endpoints under /api/knowledge
│   │   └── dashboard.routes.js    # REST endpoints under /api/dashboard
│   ├── services/
│   │   ├── ragService.js          # TF-IDF & cosine similarity document retrieval + KB seeding helper
│   │   ├── geminiService.js       # Calls Google Gemini REST API with grounded RAG prompt
│   │   └── redisService.js        # Safe get/set/delete/pattern helpers for Redis cache
│   ├── tests/
│   │   ├── setup.js               # Starts isolated MongoDB Memory Server for Jest tests
│   │   ├── auth.test.js           # Tests registration, login, validation, and JWT/role guards
│   │   ├── ticket.test.js         # Tests ticket CRUD, status updates, and agent assignment
│   │   ├── ai.test.js             # Tests RAG retrieval, Gemini mocking, no-match fallback, and Redis cache hit/miss
│   │   ├── knowledge.test.js      # Tests KB creation, listing, and search
│   │   └── dashboard.test.js      # Tests dashboard stats aggregation and Redis caching
│   ├── utils/
│   │   └── seed.js                # CLI script to seed demo accounts, KB guides, and sample tickets
│   ├── app.js                     # Configures Express middleware, CORS, /api/health, and routes
│   ├── server.js                  # Entry point that connects DB/Redis, seeds KB, and starts HTTP server
│   ├── .env.example               # Template for required backend environment variables
│   └── package.json               # Backend dependencies and npm test/lint/start scripts
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx         # SaaS sidebar navigation, header bar, and user logout UI
│   │   │   ├── ProtectedRoute.jsx # Redirects unauthenticated/unauthorized users
│   │   │   ├── StatCard.jsx       # Reusable KPI metric card
│   │   │   ├── TicketCharts.jsx   # Ticket Priority bar chart and Ticket Status donut chart
│   │   │   ├── Badges.jsx         # Color-coded status and priority badges
│   │   │   └── LoadingSpinner.jsx # Loading indicator component
│   │   ├── context/
│   │   │   ├── AuthContext.jsx    # Stores authenticated user, JWT token, and login/register/logout actions
│   │   │   └── ToastContext.jsx   # Global success/error toast notifications
│   │   ├── hooks/
│   │   │   └── useTickets.js      # Custom hook for fetching and filtering tickets
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx       # Login & Registration page
│   │   │   ├── UserDashboard.jsx  # Employee dashboard with KPIs, charts, and recent tickets
│   │   │   ├── CreateTicket.jsx   # Form to submit a new support ticket (supports AI chat pre-fill)
│   │   │   ├── MyTickets.jsx      # Searchable and filterable ticket list
│   │   │   ├── TicketDetails.jsx  # Full ticket view, editing, agent status update, and admin assignment
│   │   │   ├── AgentDashboard.jsx # IT Agent workspace for assigned and open tickets
│   │   │   ├── AdminDashboard.jsx # Admin console for assigning agents and managing all tickets
│   │   │   ├── AIAssistant.jsx    # RAG AI troubleshooting chat interface
│   │   │   └── KnowledgeBase.jsx  # Browse/search troubleshooting guides and add new guides
│   │   ├── services/              # Axios API client and endpoint service modules
│   │   ├── App.jsx                # React Router routes and role-based layout
│   │   └── main.jsx               # React entry point
│   ├── .env.example               # Template for frontend environment variables
│   └── package.json               # Frontend dependencies and Vite scripts
├── render.yaml                    # Render Blueprint for deploying Backend + Frontend
├── .gitignore                     # Excludes node_modules, .env files, dist, and coverage outputs
└── README.md                      # Complete documentation, API reference, and deployment guide
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js 20+** and **npm**
- **MongoDB Atlas** connection URI (or local MongoDB)
- **Redis** URL (Redis Cloud or local Redis — optional during local dev; app degrades gracefully if unavailable)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/it_helpdesk?retryWrites=true&w=majority
REDIS_URL=redis://localhost:6379
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

Seed sample users, knowledge base guides, and sample tickets:

```bash
npm run seed
```

Start the backend development server:

```bash
npm run dev
```

Verify health endpoint: `http://localhost:5000/api/health`

### 2. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

In `frontend/.env` (optional when using Vite proxy in dev):

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Demo Accounts (created by `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| Employee (`user`) | `user@helpdesk.com` | `Password123!` |
| IT Agent (`agent`) | `agent@helpdesk.com` | `Password123!` |
| Admin (`admin`) | `admin@helpdesk.com` | `Password123!` |

---

## Automated Testing (Jest + Supertest)

The backend test suite uses **MongoDB Memory Server** (no production DB credentials needed) and mocks Gemini API and Redis.

```bash
cd backend

# Run all tests once
npm test

# Run tests with code coverage report
npm run test:coverage

# Watch mode during development
npm run test:watch
```

---

## REST API Documentation

### Health Check
- `GET /api/health` — Returns API status, MongoDB state, and Redis availability.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`, optional `role`) |
| `POST` | `/api/auth/login` | Public | Login and receive JWT token (`email`, `password`) |
| `GET` | `/api/auth/me` | Authenticated | Get currently logged-in user profile |
| `GET` | `/api/auth/agents` | Agent / Admin | List all IT agents and admins for ticket assignment |

### Tickets (`/api/tickets`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tickets` | Authenticated | Create a new support ticket |
| `GET` | `/api/tickets` | Authenticated | List tickets (users see own; agents/admins see all; supports `status`, `priority`, `category`, `search`) |
| `GET` | `/api/tickets/:id` | Authenticated | Get ticket details by Mongo `_id` or friendly `ticketId` (`TKT-XXXXXX`) |
| `PUT` | `/api/tickets/:id` | Owner / Staff | Update ticket details |
| `DELETE` | `/api/tickets/:id` | Owner / Admin | Delete a ticket |
| `PATCH` | `/api/tickets/:id/status` | Agent / Admin | Update `status` and `resolutionNotes` |
| `PATCH` | `/api/tickets/:id/assign` | Admin | Assign ticket to `assignedAgent` ObjectId |

### AI Assistant (`/api/ai`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Authenticated | RAG retrieval (top 3 docs) -> Redis cache check -> Gemini API answer |
| `GET` | `/api/ai/history` | Authenticated | Fetch user's past AI troubleshooting conversations |

### Knowledge Base (`/api/knowledge`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/knowledge` | Agent / Admin | Add a new troubleshooting document |
| `GET` | `/api/knowledge` | Authenticated | List all troubleshooting documents (supports `?category=...`) |
| `GET` | `/api/knowledge/search?q=...` | Authenticated | Search documents using TF-IDF + cosine similarity (cached in Redis) |
| `DELETE` | `/api/knowledge/:id` | Agent / Admin | Delete a knowledge base document |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/stats` | Authenticated | Returns ticket counts, priority & status breakdown, and recent tickets (cached in Redis) |

---

## GitHub Actions CI/CD

Workflow file: `.github/workflows/ci.yml`

Triggers automatically on `push` or `pull_request` to `main`:
1. Checks out code and sets up Node.js 20.
2. Installs backend and frontend dependencies (`npm ci`).
3. Runs ESLint on both `backend` and `frontend`.
4. Runs `npm run test:coverage` in `backend` and uploads the coverage report artifact.
5. Builds the React frontend (`npm run build`).

### Required GitHub Repository Secrets
Add these under **GitHub Repository -> Settings -> Secrets and variables -> Actions**:
- `MONGODB_URI`
- `REDIS_URL`
- `GEMINI_API_KEY`
- `JWT_SECRET`

---

## Deployment Guide (Render + MongoDB Atlas + Redis Cloud)

### Step 1: Provision Databases
1. **MongoDB Atlas:** Create a free cluster, create a database user, allow network access (`0.0.0.0/0` for Render), and copy the connection string (`MONGODB_URI`).
2. **Redis Cloud (or Upstash):** Create a free Redis database and copy the Redis connection URL (`REDIS_URL`).

### Step 2: Deploy Backend (Render Web Service)
1. Go to [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Configure:
   - **Name:** `it-helpdesk-backend`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = *(your MongoDB Atlas URI)*
   - `REDIS_URL` = *(your Redis Cloud URL)*
   - `GEMINI_API_KEY` = *(your Google Gemini API Key)*
   - `GEMINI_MODEL` = `gemini-2.0-flash`
   - `JWT_SECRET` = *(generate a strong random secret)*
   - `FRONTEND_URL` = `https://<your-frontend-service>.onrender.com`
5. Deploy and verify `https://<your-backend-service>.onrender.com/api/health` returns `{"status":"ok", ...}`.

### Step 3: Deploy Frontend (Render Static Site)
1. In Render Dashboard -> **New +** -> **Static Site**.
2. Connect the same GitHub repository.
3. Configure:
   - **Name:** `it-helpdesk-frontend`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-backend-service>.onrender.com/api`
5. Under **Redirects/Rewrites**, add a rule so React Router refreshes work:
   - **Source:** `/*`
   - **Destination:** `/index.html`
   - **Action:** `Rewrite`
6. Deploy and update `FRONTEND_URL` in the backend service if your frontend URL changed.
=======
# it-help-desk
>>>>>>> 694c6980c1808ddeae6d69fd9f26ed7ff00f72b3
