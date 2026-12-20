const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Team = require('../src/models/Team');
const Registration = require('../src/models/Registration');

let mongod;

const startMongoServer = async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  await syncIndexes();
};

const stopMongoServer = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
};

const syncIndexes = async () => {
  await User.init();
  await Event.init();
  await Team.init();
  await Registration.init();
};

module.exports = { startMongoServer, stopMongoServer, syncIndexes };
