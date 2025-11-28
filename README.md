# Job Seeker and Agency Management System

A full-stack application for managing job seekers and agencies with registration, OTP verification, and chat functionality.

## Tech Stack

- **Frontend**: React.js
- **Backend**: Node.js (Express)
- **Database**: MySQL

## Features

1. **User Registration** with:
   - First name, Last name, Email, Phone (numbers only)
   - Gender (radio buttons)
   - User Type (Job Seeker or Agency)
   - Hobbies (checkboxes: Sports, Dance, Reading, Singing)
   - Profile image (PNG/JPEG only)
   - Conditional fields for Job Seekers:
     - Resume upload (.docx, .pdf)
     - Agency selection dropdown

2. **OTP Email Verification** - Users receive OTP via email after registration

3. **Password Setup** - After OTP verification, users set their password

4. **Login System** - JWT-based authentication

5. **Agency Dashboard** - View all job seekers who selected the agency, accept/decline requests

6. **Job Seeker Dashboard** - View selected agency details

7. **Chat System** - Real-time chat between approved agency and job seeker

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MySQL (WAMP/XAMPP or standalone MySQL)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=job_seeker_db
JWT_SECRET=your-secret-key-change-in-production
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

**Note**: For Gmail SMTP, you'll need to:
- Enable 2-factor authentication
- Generate an App Password (not your regular password)
- Use the App Password in `SMTP_PASS`

4. Create the MySQL database:
```sql
CREATE DATABASE job_seeker_db;
```

5. Start the backend server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The server will automatically create the required tables on first run.

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies (if not already installed):
```bash
npm install
```

3. Create a `.env` file in the frontend directory (optional):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the React development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## Usage

1. **Register as Agency**:
   - Go to `/register`
   - Fill in all required fields
   - Select "Agency" as user type
   - Complete OTP verification
   - Set password
   - Login

2. **Register as Job Seeker**:
   - Go to `/register`
   - Fill in all required fields
   - Select "Job Seeker" as user type
   - Select an agency from the dropdown
   - Upload resume (optional)
   - Complete OTP verification
   - Set password
   - Login

3. **Agency Dashboard**:
   - View all job seekers who selected your agency
   - Accept or decline job seeker requests
   - Chat with approved job seekers

4. **Job Seeker Dashboard**:
   - View your selected agency details
   - See request status (pending/accepted/declined)
   - Chat with agency once approved

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/set-password` - Set password
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Agencies
- `GET /api/agencies` - Get all agencies
- `GET /api/agencies/:id` - Get agency by ID

### Requests
- `GET /api/requests/agency/job-seekers` - Get job seekers for agency (Agency only)
- `GET /api/requests/job-seeker/agency` - Get agency for job seeker (Job Seeker only)
- `PATCH /api/requests/:requestId` - Accept/decline request (Agency only)

### Chat
- `POST /api/chat/send` - Send message
- `GET /api/chat/conversation/:otherUserId` - Get conversation
- `GET /api/chat/conversations` - Get all conversations

### Users
- `GET /api/users/profile` - Get current user profile
- `GET /api/users/:id` - Get user by ID

## File Structure

```
.
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   └── initDB.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── upload.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── agencies.js
│   │   ├── chat.js
│   │   ├── requests.js
│   │   └── users.js
│   ├── utils/
│   │   └── otp.js
│   ├── uploads/
│   │   ├── profiles/
│   │   └── resumes/
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── services/
│   │   └── App.js
│   └── package.json
└── README.md
```

## Notes

- Make sure MySQL is running before starting the backend
- The database tables are created automatically on server start
- Profile images and resumes are stored in `backend/uploads/`
- OTP expires after 10 minutes
- Chat is only available between approved connections

## Troubleshooting

1. **Database connection error**: Check MySQL is running and credentials in `.env` are correct
2. **OTP email not sending**: Verify SMTP credentials in `.env` file
3. **File upload errors**: Ensure `backend/uploads/` directory exists and has write permissions
4. **CORS errors**: Backend CORS is configured to allow all origins (adjust for production)



