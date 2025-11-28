const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// Get user profile
router.get('/profile', authenticate, (req, res) => {
  db.query(
    'SELECT id, first_name, last_name, email, phone, gender, user_type, hobbies, profile_image, resume, agency_id FROM users WHERE id = ?',
    [req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      const user = results[0];
      user.hobbies = JSON.parse(user.hobbies || '[]');
      res.json(user);
    }
  );
});

// Get user by ID
router.get('/:id', authenticate, (req, res) => {
  db.query(
    'SELECT id, first_name, last_name, email, phone, gender, user_type, hobbies, profile_image FROM users WHERE id = ?',
    [req.params.id],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      const user = results[0];
      user.hobbies = JSON.parse(user.hobbies || '[]');
      res.json(user);
    }
  );
});

module.exports = router;

