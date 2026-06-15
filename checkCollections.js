const mongoose = require('mongoose');

async function testConnection() {
  await mongoose.connect('mongodb+srv://pradaprajendhran_db_user:qmexsolution%40crackers@saravanavelcrackers.rzdtq2i.mongodb.net/sparkfest?retryWrites=true&w=majority&appName=saravanavelcrackers');
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log("Collections:", collections.map(c => c.name));
  process.exit(0);
}
testConnection();
