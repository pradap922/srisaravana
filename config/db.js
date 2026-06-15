const mongoose = require('mongoose');

const connectDB = async (retries = 5, delay = 5000) => {
  if (!process.env.MONGODB_URI) {
    console.error('\x1b[31m%s\x1b[0m', '[DB FATAL] MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  const connStr = process.env.MONGODB_URI;

  mongoose.set('strictQuery', false);

  while (retries > 0) {
    try {
      console.log(`[DB] Attempting to connect to Persistent MongoDB... (Retries left: ${retries})`);
      
      const conn = await mongoose.connect(connStr, {
        serverSelectionTimeoutMS: 10000, // 10s timeout
        socketTimeoutMS: 45000,
        family: 4 // Force IPv4 to prevent SSL TLSv1 alert internal error caused by IPv6 routing issues
      });

      // Successful connection logs requested by user
      console.log('\x1b[32m%s\x1b[0m', '✅ MongoDB Atlas Connected');
      console.log('\x1b[34m%s\x1b[0m', `📦 Database: ${conn.connection.name || 'sparkfest'}`);
      console.log('\x1b[34m%s\x1b[0m', `🌍 Cluster: saravanavelcrackers`);
      
      return conn;
    } catch (error) {
      console.error('\x1b[31m%s\x1b[0m', `[DB ERROR] Connection failed: ${error.message}`);
      retries -= 1;
      
      if (retries === 0) {
        console.error('\x1b[31m%s\x1b[0m', '[DB FATAL] All connection retries exhausted. Application must terminate.');
        process.exit(1);
      }
      
      console.log(`[DB] Waiting ${delay / 1000}s before retrying...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

// Graceful shutdown handling
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('[DB] MongoDB connection gracefully closed due to app termination');
  process.exit(0);
});

module.exports = connectDB;

module.exports = connectDB;
