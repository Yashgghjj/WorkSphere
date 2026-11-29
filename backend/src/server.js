const { server } = require('./app');
const config = require('./config');

const PORT = config.port || 5000;

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  🚀 WORKSPHERE BACKEND API SERVER RUNNING`);
  console.log(`======================================================`);
  console.log(`  ⚡ API Base:      http://localhost:${PORT}/api`);
  console.log(`  ❤️  Health Check:  http://localhost:${PORT}/api/health`);
  console.log(`  🔌 Socket.IO:     ws://localhost:${PORT}`);
  console.log(`======================================================\n`);
});

