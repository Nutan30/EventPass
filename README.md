# EventPass

College event registration, team signup, and QR check-in system built with the MERN stack.

> **One-line pitch:** Register in one click, enter with one scan.

## Features and Functionality

- **Authentication & Roles:** Register and log in as a `student` or `organizer` with JWT authentication and `bcryptjs` password hashing.
- **Organizer Event Management:** Create, edit, and delete events with capacity, deadline, fee, and individual/team settings (strictly scoped to the event owner).
- **Individual Registration & Cancellation:** Atomic seat claiming (`seatsTaken < capacity` and before `registrationDeadline`) with safe cancellation that releases seats and allows re-registration.
- **Team Registration:** Create draft teams with unique names, join via collision-resistant hex invite codes, leave while in draft, and atomically submit as leader to claim 1 seat and issue a unique ticket per member (with rollback protection).
- **QR Tickets & Check-In:** Client-side QR ticket rendering (`qrcode.react`), in-browser camera scanning (`html5-qrcode`) with manual code fallback, and single-use atomic check-in returning distinct `200`/`403`/`404`/`409` responses.
- **Organizer Dashboard:** View live KPIs (registered, checked in, seats left, attendance %) and participant roster across owned events.

## Technologies Used

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js 20 LTS, Express 4, Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database:** MongoDB Atlas
- **QR Codes:** `qrcode.react` (client-side generation), `html5-qrcode` (in-browser scanning)
- **Testing:** Jest, Supertest, `mongodb-memory-server`
- **Workflow / Tooling:** CodeZero (Code0) by Frigga Labs inside VS Code

## Application Architecture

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
│   │   ├── seed.js          # Demo data seeding script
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

## Setup and Installation

### 1. Clone the repository

```bash
git clone https://github.com/Nutan30/EventPass
cd eventpass
```

### 2. Server setup

```bash
cd server
npm install
cp .env.example .env
# Fill in your real values in server/.env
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
```

**`client/.env` variables:**
| Variable | Example | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | Backend base URL (never put secrets in `VITE_*`) |

## Running the Application

### Start backend and frontend (local development)

```bash
# Terminal 1: Backend server
cd server
npm run dev

# Terminal 2: Frontend client
cd client
npm run dev
```

### Seed demo data, tests, and production build

```bash
# Seed demo data (run from server/)
cd server
node src/seed.js

# Backend tests (in-memory MongoDB)
npm --prefix server test -- --runInBand

# Frontend production build
npm --prefix client run build
```

**Demo accounts (after running `node src/seed.js`):**

- Organizer: `organizer@demo.com` / `DemoPassword123!`
- Students: `alice@demo.com`, `bob@demo.com`, `charlie@demo.com` / `DemoPassword123!`

## API Overview

All endpoints are mounted under `/api`.

- **Standard success:** `{ "success": true, "data": ... }`
- **Standard error:** `{ "success": false, "message": "...", "code": "..." }`

| Method & Path                  | Access    | Purpose                                        |
| :----------------------------- | :-------- | :--------------------------------------------- |
| `GET /health`                  | Public    | Health check                                   |
| `POST /auth/register`          | Public    | Create account (`student` or `organizer`)      |
| `POST /auth/login`             | Public    | Log in and receive JWT                         |
| `GET /auth/me`                 | Auth      | Get current user                               |
| `GET /events`                  | Public    | List upcoming events (`?q=` search)            |
| `GET /events/:id`              | Public    | Event details with `seatsLeft`                 |
| `POST /events`                 | Organizer | Create event                                   |
| `PUT /events/:id`              | Owner     | Edit event                                     |
| `DELETE /events/:id`           | Owner     | Delete event                                   |
| `GET /events/:id/stats`        | Owner     | Registered, checked-in, seats left             |
| `GET /events/:id/participants` | Owner     | Participant roster                             |
| `POST /events/:id/register`    | Student   | Atomic individual registration                 |
| `DELETE /events/:id/register`  | Student   | Cancel registration & release seat             |
| `GET /registrations/me`        | Student   | My tickets                                     |
| `GET /events/:id/teams/me`     | Auth      | Get current user's team for an event           |
| `POST /events/:id/teams`       | Student   | Create draft team (leader)                     |
| `POST /teams/join`             | Student   | Join team via invite code                      |
| `DELETE /teams/:id/members/me` | Student   | Leave draft team                               |
| `POST /teams/:id/submit`       | Leader    | Atomically claim 1 seat & issue member tickets |
| `POST /checkin`                | Organizer | Check in by ticket code (single-use)           |

## Screenshots / Demonstration

- **Demo Video:** `<add-demo-link-here>`

### Sign Up (Student / Organizer)

![Sign Up](docs/screenshots/signup.png)

### Discover Events

![Discover Events](docs/screenshots/discover-events.png)

### My Tickets (QR Code)

![My Tickets QR Code](docs/screenshots/my-tickets-qr.png)

### Create Event (Organizer)

![Create Event](docs/screenshots/create-event.png)

### Organizer Dashboard

![Organizer Dashboard](docs/screenshots/organizer-dashboard.png)

## Known Limitations

- **JWT storage:** Stored in `localStorage` with a short `1d` expiry (XSS trade-off vs. `httpOnly` cookie + CSRF setup).
- **Non-transactional multi-step writes:** Atomic conditional updates and compensating rollbacks are used instead of multi-document MongoDB transactions (e.g., team submission and cancellation status/seat updates).
- **No email verification / password reset** in v1.
- **No offline scanning:** Gate check-in requires an active internet connection and HTTPS (for mobile camera access).
- **Free-tier cold starts:** Hosted backend services may take a moment to wake after inactivity.
- **Single college scope:** No super-admin role or multi-tenant support.

## AI Development Experience (Code0 Usage Log)

This project used **CodeZero (Code0)** by Frigga Labs inside VS Code for cross-file flow tracing, Planned Mode blueprints, security reviews, and PR/bug reviews. Rather than accepting generated code blindly, every finding was verified against actual `file:line` behavior, automated Jest/Supertest suites, and Vite production builds.

| #     | Activity / Feature                                 | Code0 Mode / Feature Used                        | Files / Areas Touched                                                                                                                                                                                                                                                    | What Code0 Did                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | What I Verified / Adjusted                                                                                                                                                                                                                                                                                                                             |
| :---- | :------------------------------------------------- | :----------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Atomic seat-claiming & cancellation race audit** | Feature Mapping (`Code-Zero` agent, `Auto` mode) | `server/src/app.js`, `server/src/routes/registration.routes.js`, `server/src/controllers/registration.controller.js`, `server/src/services/registration.service.js`, `server/src/models/Registration.js`, `server/src/services/event.service.js`                         | Traced `POST` and `DELETE /api/events/:id/register` end-to-end with `file:line` evidence. Caught non-atomic cancellation (double `seatsTaken` decrement), unfiltered `findOne({ event, user })` hitting old cancelled rows after re-registration, stale `capacity`/`deadline` checks, and a regression where cancellation decremented before transitioning status.                                                                                                                                                                                                               | Fixed `POST` to check deadline before insert, use `$expr: { $lt: ['$seatsTaken', '$capacity'] }` + `registrationDeadline: { $gt: now }` inside `findOneAndUpdate`, and wrap compensating delete in `try/catch`. Fixed `DELETE` to atomically flip `registered -> cancelled` first and decrement `seatsTaken` only after matching.                      |
| **2** | **Team workflows plan & PR review**                | `Planned` Mode + PR Review (`Code-Zero` agent)   | `server/src/services/team.service.js`, `server/src/services/team.service.test.js`, `server/src/utils/generateInviteCode.js`, `client/src/pages/TeamPage.jsx`, `client/src/App.jsx`                                                                                       | Generated the Batch 6 implementation plan (unique team names, collision-resistant invite codes, join/leave guards, leader-only submit, 1-seat atomic claim, per-member tickets, and rollback). Post-implementation review caught: malformed `TeamPage.jsx` (unclosed `catch` block and code after `export default`), a rollback concern around seat release if ticket deletion fails, and `team.service.test.js` expecting raw buffer text instead of hex-encoded invite codes.                                                                                                  | Rebuilt `TeamPage.jsx` to unwrap `data.data.*` and load existing teams via `GET /api/events/:id/teams/me`, fixed `team.service.test.js` for hex invite codes, and intentionally kept the rollback guard that refuses to release the seat if `deleteMany()` is incomplete (preventing double-booking of orphaned tickets), verified by Jest unit tests. |
| **3** | **Auth, role & ownership enforcement audit**       | `Security Reviewer` agent (`Auto` mode)          | `server/src/routes/event.routes.js`, `server/src/middleware/validate.js`, `server/src/validators/event.schema.js`, `server/src/services/event.service.js`, `server/src/controllers/checkin.controller.js`, `server/src/services/checkin.service.js`, `server/src/app.js` | Audited organizer and check-in routes with `file:line` evidence. Confirmed JWT, `stats`/`participants` ownership, and exact-string check-in checks, but caught: (1) missing `requireRole('organizer')` on `PUT/DELETE /api/events/:id` (HIGH), (2) Zod output not reassigned to `req.body` allowing mass assignment via `Object.assign` (HIGH), (3) unvalidated `ticketCode` type allowing MongoDB operator injection (MEDIUM), and (4) missing `teamRoutes` import in `app.js`.                                                                                                 | Added `requireRole('organizer')` to `PUT/DELETE`, reassigned parsed Zod data to `req.body` and allowlisted event update fields, enforced strict string validation on `ticketCode`, and imported `teamRoutes` in `app.js`.                                                                                                                              |
| **4** | **Concurrency & core workflow tests**              | `Test Writer` agent                              | `server/tests/setup.js`, `server/tests/auth.test.js`, `server/tests/events.test.js`, `server/tests/registration.test.js`, `server/tests/team.test.js`, `server/tests/checkin.test.js`                                                                                    | Wrote integration tests using Jest, Supertest, and `mongodb-memory-server` covering auth/roles, event ownership, 20-request concurrency against 5 seats, team creation/join/leave/submit guards, and single-use check-in status codes.                                                                                                                                                                                                                                                                                                                                           | Fixed swapped `registrationDeadline`/`startsAt` fixtures after adding Zod cross-field validation; verified `npm --prefix server test -- --runInBand` passes **6/6 suites (48/48 tests)** and `npm --prefix client run build` succeeds.                                                                                                                 |
| **5** | **QR ticket rendering & scanner check-in flow**    | `Bug Hunter` agent (`Auto` mode)                 | `client/src/pages/organizer/Scanner.jsx`, `client/src/api/checkin.api.js`, `client/src/components/TicketCard.jsx`, `client/src/pages/MyTickets.jsx`, `server/src/services/checkin.service.js`                                                                            | Traced QR check-in end-to-end with `file:line` evidence. Confirmed atomic `_id` + `status: "registered"` check-in update, ownership check, and `200`/`403`/`404`/`409` codes, but caught: (1) malformed `Scanner.jsx` using `window.QrCode` instead of `Html5Qrcode`, (2) unguarded duplicate scan/manual submits and dirty `manualCode` on reset, (3) double `/api/api/checkin` URL in `checkin.api.js`, (4) cancel button shown on `checked_in` tickets and event-ID state matching in `MyTickets.jsx`, and (5) `pending_payment` falling into generic `INVALID_TICKET_STATE`. | Rebuilt `Scanner.jsx` with `html5-qrcode`, in-flight lock ref, reactive submitting state, and clean reset; fixed `checkin.api.js` path to `/checkin`; restricted cancel button to `registered` tickets and matched by ticket `_id`; added `PENDING_PAYMENT` `409` error code in `checkin.service.js`.                                                  |
