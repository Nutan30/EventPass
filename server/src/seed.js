require('node:dns').setServers(['1.1.1.1', '1.0.0.1']);
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Event = require('./models/Event');
const Team = require('./models/Team');
const Registration = require('./models/Registration');

const seedDemoData = async () => {
  // Connect to test database
  const mongooseUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/eventpass';
  await mongoose.connect(mongooseUri);

  const rounds = parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
  const demoPasswordHash = await bcrypt.hash('DemoPassword123!', rounds);

  // Create demo organizer
  const organizer = await User.create({
    name: 'Demo Organizer',
    email: 'organizer@demo.com',
    passwordHash: demoPasswordHash,
    role: 'organizer',
  });

  // Create demo students
  const students = await Promise.all([
    User.create({ name: 'Alice Student', email: 'alice@demo.com', passwordHash: demoPasswordHash }),
    User.create({ name: 'Bob Student', email: 'bob@demo.com', passwordHash: demoPasswordHash }),
    User.create({ name: 'Charlie Student', email: 'charlie@demo.com', passwordHash: demoPasswordHash }),
  ]);

  // Create sample events
  const events = await Promise.all([
    Event.create({
      title: 'Demo Workshop',
      description: 'A sample workshop event',
      venue: 'Room 301',
      startsAt: new Date(Date.now() + 86400000), // tomorrow
      registrationDeadline: new Date(Date.now() + 43200000), // 12 hours from now
      capacity: 20,
      seatsTaken: 2,
      participationType: 'individual',
      fee: 0,
      createdBy: organizer._id,
    }),
    Event.create({
      title: 'Demo Hackathon',
      description: 'A sample hackathon event',
      venue: 'Main Hall',
      startsAt: new Date(Date.now() + 604800000), // 7 days from now
      registrationDeadline: new Date(Date.now() + 518400000), // 6 days from now
      capacity: 5,
      seatsTaken: 1,
      participationType: 'team',
      minTeamSize: 2,
      maxTeamSize: 4,
      fee: 0,
      createdBy: organizer._id,
    }),
  ]);

  // Create demo registrations for individual event
  await Promise.all([
    Registration.create({
      event: events[0]._id,
      user: students[0]._id,
      ticketCode: 'DEMO001',
      status: 'registered',
    }),
    Registration.create({
      event: events[0]._id,
      user: students[1]._id,
      ticketCode: 'DEMO002',
      status: 'registered',
    }),
  ]);

  // Create sample team with members
  const team = await Team.create({
    event: events[1]._id,
    name: 'Demo Team',
    leader: students[0]._id,
    members: [
      { user: students[0]._id, joinedAt: new Date() },
      { user: students[1]._id, joinedAt: new Date() },
    ],
    inviteCode: 'DEMOINV123',
    status: 'registered',
  });

  // Create team member registrations
  await Promise.all([
    Registration.create({
      event: events[1]._id,
      user: students[0]._id,
      team: team._id,
      ticketCode: 'DEMO003',
      status: 'registered',
    }),
    Registration.create({
      event: events[1]._id,
      user: students[1]._id,
      team: team._id,
      ticketCode: 'DEMO004',
      status: 'registered',
    }),
  ]);

  console.log('Demo data seeded successfully!');
  console.log(`- Organizer: organizer@demo.com`);
  console.log(`- Students: alice@demo.com, bob@demo.com, charlie@demo.com`);
  console.log(`- Events: Demo Workshop (individual), Demo Hackathon (team)`);
  console.log(`- Team: Demo Team with members Alice and Bob`);
  console.log(`- Registrations created: 4`);

  await mongoose.disconnect();
};

seedDemoData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});