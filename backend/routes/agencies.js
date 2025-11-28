const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, checkUserType } = require('../middleware/auth');

// Get all agencies (for job seeker registration)
// Show all agencies regardless of verification status for registration
router.get('/', (req, res) => {
  db.query(
    `SELECT id, first_name, last_name, email, phone, profile_image, is_verified
     FROM users 
     WHERE user_type = 'Agency' AND is_active = TRUE
     ORDER BY is_verified DESC, first_name ASC`,
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }
      res.json(results);
    }
  );
});

// Get agency details by ID
router.get('/:id', authenticate, (req, res) => {
  const agencyId = req.params.id;

  db.query(
    `SELECT id, first_name, last_name, email, phone, gender, hobbies, profile_image 
     FROM users 
     WHERE id = ? AND user_type = 'Agency' AND is_verified = TRUE`,
    [agencyId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'Agency not found' });
      }

      const agency = results[0];
      agency.hobbies = JSON.parse(agency.hobbies || '[]');
      res.json(agency);
    }
  );
});

module.exports = router;

