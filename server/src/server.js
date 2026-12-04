require('dotenv').config();
const http = require('http'), jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./app');

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || '*' } });
io.use((s, next) => {
  try { s.user = jwt.verify(s.handshake.auth.token, process.env.JWT_SECRET); next(); }
  catch { next(new Error('Unauthorized Access')); }
});
io.on('connection', (s) => s.join('u' + s.user.id));
require('./notify').init(io);
server.listen(process.env.PORT || 4000, () => console.log('LMS API running on port', process.env.PORT || 4000));
