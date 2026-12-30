const mongoose = require("mongoose");

function getAuthConnection() {
  return mongoose.connection;
}

module.exports = { getAuthConnection };