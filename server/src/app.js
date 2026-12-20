const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const env = require('./config/env');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const { eventRegistrationRouter, myRegistrationRouter } = require('./routes/registration.routes');
const checkinRoutes = require('./routes/checkin.routes');
const teamRoutes = require('./routes/team.routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
}));
app.use(morgan('dev'));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api/auth', authRoutes);

app.use('/api/events', eventRoutes);

app.use('/api/events', eventRegistrationRouter);
app.use('/api/registrations', myRegistrationRouter);
app.use('/api', teamRoutes);

app.use('/api/checkin', checkinRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;