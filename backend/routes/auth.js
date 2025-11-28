const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const upload = require('../middleware/upload');
const { generateOTP, sendOTP } = require('../utils/otp');
const { authenticate } = require('../middleware/auth');

// Register user
router.post('/register', upload.fields([
  { name: 'profile_image', maxCount: 1 },
  { name: 'resume', maxCount: 1 }
]), async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      gender,
      user_type,
      hobbies,
      agency_id
    } = req.body;

    // Validate required fields
    if (!first_name || !last_name || !email || !phone || !gender || !user_type) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    // Check if email already exists
    db.query('SELECT id FROM users WHERE email = ?', [email], async (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length > 0) {
        return res.status(400).json({ message: 'Email already registered' });
      }

      // Parse hobbies if it's a string
      let hobbiesArray = hobbies;
      if (typeof hobbies === 'string') {
        try {
          hobbiesArray = JSON.parse(hobbies);
        } catch (e) {
          hobbiesArray = hobbies.split(',').map(h => h.trim());
        }
      }

      // Handle file uploads
      const profileImage = req.files?.profile_image?.[0]?.filename;
      const resume = req.files?.resume?.[0]?.filename;

      // Validate job seeker requirements
      if (user_type === 'Job Seeker') {
        if (!agency_id) {
          return res.status(400).json({ message: 'Agency selection is required for Job Seekers' });
        }
        // Verify agency exists
        db.query('SELECT id FROM users WHERE id = ? AND user_type = "Agency"', [agency_id], (err, agencyResults) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err });
          }
          if (agencyResults.length === 0) {
            return res.status(400).json({ message: 'Invalid agency selected' });
          }

          // Generate OTP
          const otp = generateOTP();
          const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

          // Insert user
          const insertQuery = `
            INSERT INTO users (
              first_name, last_name, email, phone, gender, user_type,
              hobbies, profile_image, resume, agency_id, otp, otp_expires
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          db.query(
            insertQuery,
            [
              first_name,
              last_name,
              email,
              phone,
              gender,
              user_type,
              JSON.stringify(hobbiesArray),
              profileImage,
              resume,
              agency_id,
              otp,
              otpExpires
            ],
            async (err, result) => {
              if (err) {
                return res.status(500).json({ message: 'Registration failed', error: err });
              }

              // Create request if job seeker
              if (user_type === 'Job Seeker' && agency_id) {
                db.query(
                  'INSERT INTO requests (job_seeker_id, agency_id, status) VALUES (?, ?, ?)',
                  [result.insertId, agency_id, 'pending'],
                  (err) => {
                    if (err) {
                      console.error('Error creating request:', err);
                    }
                  }
                );
              }

              // Send OTP (will log to console if email not configured)
              await sendOTP(email, otp);

              res.status(201).json({
                message: 'Registration successful. Please verify your email with OTP.',
                userId: result.insertId,
                otp: process.env.NODE_ENV === 'development' ? otp : undefined // Only send OTP in development
              });
            }
          );
        });
        return; // Exit early for Job Seeker
      }

      // Generate OTP for Agency
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Insert user
      const insertQuery = `
        INSERT INTO users (
          first_name, last_name, email, phone, gender, user_type,
          hobbies, profile_image, resume, agency_id, otp, otp_expires
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.query(
        insertQuery,
        [
          first_name,
          last_name,
          email,
          phone,
          gender,
          user_type,
          JSON.stringify(hobbiesArray),
          profileImage,
          resume,
          null,
          otp,
          otpExpires
        ],
        async (err, result) => {
          if (err) {
            return res.status(500).json({ message: 'Registration failed', error: err });
          }

          // Send OTP (will log to console if email not configured)
          await sendOTP(email, otp);

          res.status(201).json({
            message: 'Registration successful. Please verify your email with OTP.',
            userId: result.insertId,
            otp: process.env.NODE_ENV === 'development' ? otp : undefined // Only send OTP in development
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Verify OTP
router.post('/verify-otp', (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and OTP are required' });
  }

  db.query(
    'SELECT id, otp, otp_expires FROM users WHERE email = ? AND is_verified = FALSE',
    [email],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: 'Invalid email or already verified' });
      }

      const user = results[0];
      const now = new Date();

      if (new Date(user.otp_expires) < now) {
        return res.status(400).json({ message: 'OTP has expired' });
      }

      if (user.otp !== otp) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }

      // OTP verified successfully
      db.query(
        'UPDATE users SET is_verified = TRUE, otp = NULL, otp_expires = NULL WHERE id = ?',
        [user.id],
        (err) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err });
          }

          res.json({ message: 'OTP verified successfully', userId: user.id });
        }
      );
    }
  );
});

// Set password
router.post('/set-password', (req, res) => {
  const { email, password, confirmPassword } = req.body;

  if (!email || !password || !confirmPassword) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  db.query(
    'SELECT id, is_verified FROM users WHERE email = ?',
    [email],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: 'User not found' });
      }

      if (!results[0].is_verified) {
        return res.status(400).json({ message: 'Please verify your email first' });
      }

      // Hash password
      bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) {
          return res.status(500).json({ message: 'Error hashing password', error: err });
        }

        db.query(
          'UPDATE users SET password = ? WHERE id = ?',
          [hashedPassword, results[0].id],
          (err) => {
            if (err) {
              return res.status(500).json({ message: 'Database error', error: err });
            }

            res.json({ message: 'Password set successfully' });
          }
        );
      });
    }
  );
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  db.query(
    'SELECT id, email, password, user_type, first_name, last_name, is_verified, is_active FROM users WHERE email = ?',
    [email],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const user = results[0];

      if (!user.is_verified) {
        return res.status(401).json({ message: 'Please verify your email first' });
      }

      if (!user.is_active) {
        return res.status(401).json({ message: 'Account is deactivated' });
      }

      if (!user.password) {
        return res.status(401).json({ message: 'Please set your password first' });
      }

      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err) {
          return res.status(500).json({ message: 'Error comparing passwords', error: err });
        }

        if (!isMatch) {
          return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { userId: user.id, userType: user.user_type },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '7d' }
        );

        res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.id,
            email: user.email,
            userType: user.user_type,
            name: `${user.first_name} ${user.last_name}`
          }
        });
      });
    }
  );
});

// Get current user
router.get('/me', authenticate, (req, res) => {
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

module.exports = router;

