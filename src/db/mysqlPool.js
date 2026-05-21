const mysql = require('mysql2/promise');
const databaseConfig = require('../config/database');

const pool = mysql.createPool({
  ...databaseConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
