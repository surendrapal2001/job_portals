const db = require('./database');

const initDB = () => {
  // Create users table (without foreign key first, then add it)
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone VARCHAR(20) NOT NULL,
      gender ENUM('Male', 'Female', 'Other') NOT NULL,
      user_type ENUM('Job Seeker', 'Agency') NOT NULL,
      hobbies JSON,
      profile_image VARCHAR(255),
      resume VARCHAR(255),
      agency_id INT,
      password VARCHAR(255),
      otp VARCHAR(6),
      otp_expires DATETIME,
      is_verified BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  // Add foreign key constraint separately
  const addForeignKey = `
    SET @dbname = DATABASE();
    SET @tablename = 'users';
    SET @columnname = 'agency_id';
    SET @constraintname = 'fk_users_agency';
    SET @preparedStatement = (SELECT IF(
      (
        SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
        WHERE
          (table_name = @tablename)
          AND (table_schema = @dbname)
          AND (constraint_name = @constraintname)
      ) > 0,
      'SELECT 1',
      CONCAT('ALTER TABLE ', @tablename, ' ADD CONSTRAINT ', @constraintname, ' FOREIGN KEY (', @columnname, ') REFERENCES users(id) ON DELETE SET NULL')
    ));
    PREPARE stmt FROM @preparedStatement;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  `;

  // Create requests table (for agency-job seeker relationships)
  const createRequestsTable = `
    CREATE TABLE IF NOT EXISTS requests (
      id INT PRIMARY KEY AUTO_INCREMENT,
      job_seeker_id INT NOT NULL,
      agency_id INT NOT NULL,
      status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (job_seeker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (agency_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_request (job_seeker_id, agency_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  // Create chat_messages table
  const createChatTable = `
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INT PRIMARY KEY AUTO_INCREMENT,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_conversation (sender_id, receiver_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  db.query(createUsersTable, (err) => {
    if (err) {
      console.error('Error creating users table:', err);
    } else {
      console.log('Users table created/verified');
      // Add foreign key constraint if it doesn't exist
      db.query(addForeignKey, (err) => {
        if (err && !err.message.includes('Duplicate key name') && !err.message.includes('already exists')) {
          console.log('Note: Foreign key may already exist');
        }
      });
    }
  });

  db.query(createRequestsTable, (err) => {
    if (err) {
      console.error('Error creating requests table:', err);
    } else {
      console.log('Requests table created/verified');
    }
  });

  db.query(createChatTable, (err) => {
    if (err) {
      console.error('Error creating chat_messages table:', err);
    } else {
      console.log('Chat messages table created/verified');
    }
  });
};

module.exports = initDB;

