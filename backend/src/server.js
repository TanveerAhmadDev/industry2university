require('dotenv').config();
const http = require('http');
const app = require('./app');
const realtime = require('./realtime');

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  console.error('Missing JWT_SECRET or DATABASE_URL in .env');
  process.exit(1);
}

const port = process.env.PORT || 5000;
const server = http.createServer(app);
const io = realtime.init(server, app.locals.origins);
server.listen(port, () => console.log(`API running on http://localhost:${port}`));

// Deploys and restarts send SIGTERM: stop taking requests, then exit
process.on('SIGTERM', () => {
  io.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 8000).unref();
});
