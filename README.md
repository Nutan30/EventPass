# EventPass

College event registration, team signup, and QR check-in system built with the MERN stack.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js 20 LTS, Express 4, Mongoose, Zod, JWT, bcryptjs
- **Database:** MongoDB Atlas
- **QR:** `qrcode.react` (generation), `html5-qrcode` (scanning)
- **Testing:** Jest, Supertest, `mongodb-memory-server`

## Code0 Usage Log

| # | Activity / Feature | Code0 Mode / Feature Used | Files / Areas Touched | What Code0 Did | What I Verified / Adjusted |
|---|---|---|---|---|---|
| 1 | Atomic seat-claiming & cancellation race audit | Feature Mapping (Code-Zero agent, Auto mode) | server/src/app.js, server/src/routes/registration.routes.js, server/src/controllers/registration.controller.js, server/src/services/registration.service.js, server/src/models/Registration.js, server/src/services/event.service.js | Traced POST and DELETE /api/events/:id/register end-to-end with file:line evidence. Verified POST ordering and partial unique index, but caught: (1) non-atomic cancel allowing double seatsTaken decrement, (2) unfiltered findOne({ event, user }) targeting an old cancelled row after re-registration, (3) stale event.capacity/deadline predicate, and (4) missing try/catch cleanup on seat-update error. | Fixed cancellation to use atomic findOneAndUpdate filtered by status: 'registered', switched POST seat claim to $expr: { $lt: ['$seatsTaken', '$capacity'] } + registrationDeadline: { $gt: now }, and wrapped compensating delete in try/catch. |