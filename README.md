# EventPass

College event registration, team signup, and QR check-in system built with the MERN stack.

> **One-line pitch:** Register in one click, enter with one scan.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js 20 LTS, Express 4, Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database:** MongoDB Atlas
- **QR Codes:** `qrcode.react` (client-side generation), `html5-qrcode` (in-browser scanning)
- **Testing:** Jest, Supertest, `mongodb-memory-server`
- **Workflow / Tooling:** CodeZero (Code0) by Frigga Labs inside VS Code

## Project Structure
```text
eventpass/
├── README.md
├── .gitignore
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js           # Express app (imported by tests)
│   │   ├── server.js        # DB connection & HTTP listener
│   │   ├── config/          # env validation, db connection
│   │   ├── models/          # User, Event, Team, Registration
│   │   ├── routes/          # auth, events, registrations, teams, checkin
│   │   ├── controllers/
│   │   ├── services/        # Business logic & atomic DB updates
│   │   ├── middleware/      # auth, requireRole, validate, rateLimiter, errorHandler
│   │   ├── validators/      # Zod schemas
│   │   └── utils/           # ApiError, asyncHandler, ticket & invite code generators
│   └── tests/
└── client/
    ├── .env.example
    ├── package.json
    └── src/
        ├── api/             # Axios instance & endpoint helpers
        ├── context/         # AuthContext
        ├── components/      # Navbar, ProtectedRoute, EventCard, SeatsBadge, TicketCard
        ├── pages/           # Login, Signup, Events, EventDetail, TeamPage, MyTickets
        │   └── organizer/   # CreateEvent, EditEvent, EventDashboard, Scanner
        └── utils/           # formatDate, formatMoney
```

## Setup & Local Development

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd eventpass
```

### 2. Server setup
```bash
cd server
npm install
cp .env.example .env
# Fill in your real values in server/.env
npm run dev
```

**`server/.env` variables:**
| Variable | Example | Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Set to `production` when deployed |
| `PORT` | `5000` | Supplied automatically by hosts like Render |
| `MONGODB_URI` | `mongodb+srv://...` | MongoDB Atlas connection string |
| `JWT_SECRET` | `<64+ random chars>` | Generate with `crypto.randomBytes(48).toString('hex')` |
| `JWT_EXPIRES_IN` | `1d` | Short expiry limits exposure |
| `BCRYPT_ROUNDS` | `10` | Password hashing cost factor |
| `CLIENT_URL` | `http://localhost:5173` | Exact frontend origin for CORS (no trailing slash) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | 15 minutes |
| `RATE_LIMIT_MAX` | `100` | General rate limit |

### 3. Client setup
```bash
cd ../client
npm install
cp .env.example .env
# Fill in client/.env
npm run dev
```

**`client/.env` variables:**
| Variable | Example | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | Backend base URL (never put secrets in `VITE_*`) |

### 4. Tests & Build
```bash
# Backend tests (in-memory MongoDB)
npm --prefix server test -- --runInBand

# Frontend production build
npm --prefix client run build
```

## API Overview
All endpoints are mounted under `/api`.
- **Standard success:** `{ "success": true, "data": ... }`
- **Standard error:** `{ "success": false, "message": "...", "code": "..." }`

| Method & Path | Access | Purpose |
| :--- | :--- | :--- |
| `POST /auth/register` | Public | Create account (`student` or `organizer`) |
| `POST /auth/login` | Public | Log in and receive JWT |
| `GET /auth/me` | Auth | Get current user |
| `GET /events` | Public | List upcoming events (`?q=` search) |
| `GET /events/:id` | Public | Event details with `seatsLeft` |
| `POST /events` | Organizer | Create event |
| `PUT /events/:id` | Owner | Edit event |
| `DELETE /events/:id` | Owner | Delete event |
| `GET /events/:id/stats` | Owner | Registered, checked-in, seats left |
| `GET /events/:id/participants` | Owner | Participant roster |
| `POST /events/:id/register` | Student | Atomic individual registration |
| `DELETE /events/:id/register` | Student | Cancel registration & release seat |
| `GET /registrations/me` | Student | My tickets |
| `POST /events/:id/teams` | Student | Create draft team (leader) |
| `POST /teams/join` | Student | Join team via invite code |
| `DELETE /teams/:id/members/me` | Student | Leave draft team |
| `POST /teams/:id/submit` | Leader | Atomically claim 1 seat & issue member tickets |
| `POST /checkin` | Organizer | Check in by ticket code (single-use) |

## Known Limitations
- **JWT storage:** Stored in `localStorage` with a short `1d` expiry (XSS trade-off vs. `httpOnly` cookie + CSRF setup).
- **Non-transactional multi-step writes:** Atomic conditional updates and compensating rollbacks are used instead of multi-document MongoDB transactions (e.g., team submission and cancellation status/seat updates).
- **No email verification / password reset** in v1.
- **No offline scanning:** Gate check-in requires an active internet connection and HTTPS (for mobile camera access).
- **Free-tier cold starts:** Hosted backend services may take a moment to wake after inactivity.
- **Single college scope:** No super-admin role or multi-tenant support.

## Code0 Usage Log

This project used **CodeZero (Code0)** by Frigga Labs inside VS Code for cross-file flow tracing, Planned Mode blueprints, and PR/bug reviews.

| # | Activity / Feature | Code0 Mode / Feature Used | Files / Areas Touched | What Code0 Did | What I Verified / Adjusted |
| :- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Atomic seat-claiming & cancellation race audit** | Feature Mapping (`Code-Zero` agent, `Auto` mode) | `server/src/app.js`, `server/src/routes/registration.routes.js`, `server/src/controllers/registration.controller.js`, `server/src/services/registration.service.js`, `server/src/models/Registration.js`, `server/src/services/event.service.js` | Traced `POST` and `DELETE /api/events/:id/register` end-to-end with `file:line` evidence. Caught non-atomic cancellation (double `seatsTaken` decrement), unfiltered `findOne({ event, user })` hitting old cancelled rows after re-registration, stale `capacity`/`deadline` checks, and a regression where cancellation decremented before transitioning status. | Fixed `POST` to check deadline before insert, use `$expr: { $lt: ['$seatsTaken', '$capacity'] }` + `registrationDeadline: { $gt: now }` inside `findOneAndUpdate`, and wrap compensating delete in `try/catch`. Fixed `DELETE` to atomically flip `registered -> cancelled` first and decrement `seatsTaken` only after matching. |
| **2** | **Team workflows plan & PR review** | `Planned` Mode + PR Review (`Code-Zero` agent) | `server/src/services/team.service.js`, `server/src/services/team.service.test.js`, `server/src/utils/generateInviteCode.js`, `client/src/pages/TeamPage.jsx`, `client/src/App.jsx` | Generated the Batch 6 implementation plan (unique team names, collision-resistant invite codes, join/leave guards, leader-only submit, 1-seat atomic claim, per-member tickets, and rollback). Post-implementation review caught: malformed `TeamPage.jsx` (unclosed `catch` block and code after `export default`), a rollback gap skipping seat release if ticket deletion fails, and `team.service.test.js` expecting raw buffer text instead of hex-encoded invite codes. | *(Update after applying fixes & running `npm test` / `npm run build`)* |
| **3** | **Auth, role & ownership enforcement audit** | `Security Reviewer` agent | `server/src/middleware/auth.js`, `server/src/middleware/requireRole.js`, `server/src/routes/event.routes.js`, `server/src/routes/checkin.routes.js`, `server/src/services/event.service.js`, `server/src/services/checkin.service.js` | *(Pending — run in Batch 7)* | *(Pending)* |
| **4** | **Concurrency & core workflow tests** | `Test Writer` agent | `server/tests/setup.js`, `server/tests/registration.test.js`, `server/tests/checkin.test.js` | *(Pending — run in Batch 8)* | *(Pending)* |
| **5** | **QR ticket rendering & scanner check-in flow** | `Code-Zero` / `Bug Hunter` agent | `client/src/components/TicketCard.jsx`, `client/src/pages/MyTickets.jsx`, `client/src/pages/organizer/Scanner.jsx`, `server/src/services/checkin.service.js` | *(Pending — run in Batch 7)* | *(Pending)* |