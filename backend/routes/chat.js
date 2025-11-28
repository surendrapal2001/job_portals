const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// Send a message
router.post('/send', authenticate, (req, res) => {
  const { receiver_id, message } = req.body;

  if (!receiver_id || !message) {
    return res.status(400).json({ message: 'Receiver ID and message are required' });
  }

  // Check if there's an accepted request between users
  db.query(
    `SELECT * FROM requests 
     WHERE ((job_seeker_id = ? AND agency_id = ?) OR (job_seeker_id = ? AND agency_id = ?))
     AND status = 'accepted'`,
    [req.userId, receiver_id, receiver_id, req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(403).json({ message: 'You can only chat with approved connections' });
      }

      db.query(
        'INSERT INTO chat_messages (sender_id, receiver_id, message) VALUES (?, ?, ?)',
        [req.userId, receiver_id, message],
        (err, result) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err });
          }

          res.status(201).json({
            message: 'Message sent successfully',
            messageId: result.insertId
          });
        }
      );
    }
  );
});

// Get conversation between two users
router.get('/conversation/:otherUserId', authenticate, (req, res) => {
  const { otherUserId } = req.params;

  db.query(
    `SELECT 
      cm.id, cm.sender_id, cm.receiver_id, cm.message, cm.created_at,
      u.first_name, u.last_name, u.profile_image
     FROM chat_messages cm
     JOIN users u ON cm.sender_id = u.id
     WHERE (cm.sender_id = ? AND cm.receiver_id = ?) 
        OR (cm.sender_id = ? AND cm.receiver_id = ?)
     ORDER BY cm.created_at ASC`,
    [req.userId, otherUserId, otherUserId, req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      res.json(results);
    }
  );
});

// Get all conversations for current user
router.get('/conversations', authenticate, (req, res) => {
  db.query(
    `SELECT DISTINCT
      CASE 
        WHEN cm.sender_id = ? THEN cm.receiver_id
        ELSE cm.sender_id
      END as other_user_id,
      u.first_name, u.last_name, u.profile_image, u.user_type,
      (SELECT message FROM chat_messages 
       WHERE (sender_id = ? AND receiver_id = other_user_id) 
          OR (sender_id = other_user_id AND receiver_id = ?)
       ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT created_at FROM chat_messages 
       WHERE (sender_id = ? AND receiver_id = other_user_id) 
          OR (sender_id = other_user_id AND receiver_id = ?)
       ORDER BY created_at DESC LIMIT 1) as last_message_time
     FROM chat_messages cm
     JOIN users u ON (
       CASE 
         WHEN cm.sender_id = ? THEN cm.receiver_id = u.id
         ELSE cm.sender_id = u.id
       END
     )
     WHERE cm.sender_id = ? OR cm.receiver_id = ?
     ORDER BY last_message_time DESC`,
    [
      req.userId, req.userId, req.userId, req.userId, req.userId,
      req.userId, req.userId, req.userId
    ],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      res.json(results);
    }
  );
});

module.exports = router;



