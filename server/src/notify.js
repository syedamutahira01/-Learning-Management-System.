const pool = require('./db');
let io;
exports.init = (i) => { io = i; };
// Persist a notification and push it live to each user's Socket.IO room.
exports.notify = async (userIds, title, body = '') => {
  for (const id of userIds) {
    const { rows } = await pool.query('INSERT INTO notifications(user_id,title,body) VALUES($1,$2,$3) RETURNING *', [id, title, body]);
    if (io) io.to('u' + id).emit('notification', rows[0]);
  }
};
