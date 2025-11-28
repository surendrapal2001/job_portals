const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, checkUserType } = require('../middleware/auth');

// Get all job seekers for an agency
router.get('/agency/job-seekers', authenticate, checkUserType(['Agency']), (req, res) => {
  db.query(
    `SELECT 
      r.id as request_id, u.id, u.first_name, u.last_name, u.email, u.phone, u.gender, 
      u.hobbies, u.profile_image, u.resume, r.status, r.created_at as request_date
     FROM requests r
     JOIN users u ON r.job_seeker_id = u.id
     WHERE r.agency_id = ?
     ORDER BY r.created_at DESC`,
    [req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      results.forEach(user => {
        user.hobbies = JSON.parse(user.hobbies || '[]');
      });

      res.json(results);
    }
  );
});

// Accept or decline a job seeker request
router.patch('/:requestId', authenticate, checkUserType(['Agency']), (req, res) => {
  const { requestId } = req.params;
  const { status } = req.body;

  if (!['accepted', 'declined'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Must be "accepted" or "declined"' });
  }

  db.query(
    'SELECT * FROM requests WHERE id = ? AND agency_id = ?',
    [requestId, req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'Request not found' });
      }

      db.query(
        'UPDATE requests SET status = ? WHERE id = ?',
        [status, requestId],
        (err) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err });
          }

          res.json({ message: `Request ${status} successfully` });
        }
      );
    }
  );
});

// Get agency details for a job seeker
router.get('/job-seeker/agency', authenticate, checkUserType(['Job Seeker']), (req, res) => {
  db.query(
    `SELECT 
      r.id as request_id, r.status, r.created_at as request_date,
      u.id, u.first_name, u.last_name, u.email, u.phone, u.gender, 
      u.hobbies, u.profile_image
     FROM requests r
     JOIN users u ON r.agency_id = u.id
     WHERE r.job_seeker_id = ?
     ORDER BY r.created_at DESC
     LIMIT 1`,
    [req.userId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'No agency found for this job seeker' });
      }

      const agency = results[0];
      agency.hobbies = JSON.parse(agency.hobbies || '[]');
      res.json(agency);
    }
  );
});

module.exports = router;

