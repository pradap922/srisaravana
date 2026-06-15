let io;

module.exports = {
  initSocket: (server) => {
    const { Server } = require('socket.io');
    io = new Server(server, {
      cors: {
        origin: process.env.NODE_ENV === 'production' 
          ? ['https://saravanavel-crackers.com'] 
          : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003'],
        credentials: true
      }
    });

    io.on('connection', (socket) => {
      console.log('Admin connected to socket:', socket.id);
      
      socket.on('disconnect', () => {
        console.log('Admin disconnected:', socket.id);
      });
    });
    return io;
  },
  getIO: () => {
    if (!io) {
      throw new Error('Socket.io not initialized!');
    }
    return io;
  }
};
