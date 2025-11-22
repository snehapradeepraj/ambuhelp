# Authentication System Update - AmbuHelp MVP

## Overview

This update removes anonymous user access and implements a complete authentication system using MongoDB Atlas and FastAPI with JWT tokens.

## Changes Made

### 1. Backend Changes (`main_merged.py`)

#### Database Collection Added

- **`users_col`**: New MongoDB collection for storing user credentials

#### Authentication System

- ✅ Replaced hardcoded user list with MongoDB-based user storage
- ✅ Added JWT token generation and verification
- ✅ Implemented secure password hashing with Argon2
- ✅ Added authentication middleware dependencies

#### New API Endpoints

**POST `/register`** - User Registration (FastAPI Swagger)

```json
{
  "username": "string",
  "password": "string",
  "role": "user|dispatcher|driver|hospital",
  "full_name": "string (optional)",
  "phone": "string (optional)"
}
```

**Response:**

```json
{
  "message": "User registered successfully",
  "username": "string",
  "role": "string"
}
```

#### Protected Endpoints

- **POST `/incident`** - Now requires authentication (Bearer token)
  - Automatically tracks `created_by` username
  - Records `user_role` for audit purposes

#### Updated Login Flow

- POST `/login` now returns JWT token in redirect URL
- Token format: `?token=<JWT_TOKEN>`
- Token expires after 60 minutes (configurable)

#### Default Users Created on Startup

```
Username: dispatcher1 | Password: pass123 | Role: dispatcher
Username: driver1      | Password: pass123 | Role: driver
Username: hospital1    | Password: pass123 | Role: hospital
Username: user1        | Password: pass123 | Role: user
```

### 2. Frontend Changes

#### `login.html` - Complete Refurbishment

✅ **Modern UI Design**

- Gradient background with animated waves
- Glassmorphism card design
- Smooth animations (fade-in, shake, pulse)
- Professional color scheme (purple/blue gradient)

✅ **Enhanced Features**

- 🚑 Ambulance emoji logo with pulse animation
- User-friendly role selector with emojis
- Loading state on button with spinner
- Better error messaging with styled alerts
- Auto-focus on username field
- Keyboard navigation (Enter key support)
- Form validation before submission
- Display of default test credentials

✅ **User Experience**

- Responsive design for mobile/tablet
- Hover effects and transitions
- Shake animation on errors
- Clear visual feedback

#### `user.html` - Authentication Required

✅ **Removed Anonymous Access**

- Token validation on page load
- Redirects to login if no token present
- Displays authentication error for unauthorized access

✅ **New Features**

- User info banner showing logged-in username
- Logout button with session clearing
- Token stored in sessionStorage
- JWT payload parsing for username display

✅ **Updated Emergency Booking**

- Uses authenticated user's name (not "Anonymous")
- Includes user phone if available
- Sends Authorization header with API requests

### 3. Security Enhancements

#### Token-Based Authentication

- JWT tokens with expiration (60 minutes)
- HS256 algorithm for signing
- Bearer token in Authorization header
- Token verification middleware

#### Password Security

- Argon2 hashing algorithm
- No plaintext passwords stored
- Secure password comparison

#### Protected Routes

- `/incident` endpoint requires authentication
- Token validated on each protected request
- User identity tracked in database records

## How to Use

### 1. Register New Users (via FastAPI Swagger)

Navigate to: `http://localhost:8000/docs`

1. Find the **POST `/register`** endpoint
2. Click "Try it out"
3. Enter user details:

```json
{
  "username": "john_doe",
  "password": "secure_password",
  "role": "user",
  "full_name": "John Doe",
  "phone": "9876543210"
}
```

4. Execute to create user in MongoDB Atlas

### 2. Login via Portal

1. Navigate to `http://localhost:8000/`
2. Enter credentials:
   - **Username**: user1 (or your created username)
   - **Password**: pass123 (or your password)
   - **Role**: User (Emergency Booking)
3. Click "Login"
4. Redirects to appropriate dashboard with token

### 3. Emergency Booking (Authenticated)

1. After login, you'll see user info banner
2. Click "🚨 Emergency Ambulance" button
3. System uses your authenticated identity
4. No more "Anonymous" bookings!

### 4. Direct MongoDB User Creation

Connect to MongoDB Atlas and insert directly:

```javascript
db.users.insertOne({
  username: "newuser",
  password: "$argon2id$v=19$...", // Use /register endpoint to hash
  role: "user",
  full_name: "New User",
  phone: "1234567890",
  created_at: new ISODate(),
});
```

**Note**: Use the `/register` endpoint for proper password hashing!

## API Authentication

### Including Token in Requests

**JavaScript (Fetch API)**

```javascript
const token = sessionStorage.getItem("auth_token");

fetch("http://localhost:8000/incident", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    caller_name: "John Doe",
    caller_phone: "9876543210",
    lat: 12.9716,
    lon: 77.5946,
    severity: "high",
  }),
});
```

**cURL**

```bash
curl -X POST "http://localhost:8000/incident" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "caller_name": "John Doe",
    "caller_phone": "9876543210",
    "lat": 12.9716,
    "lon": 77.5946,
    "severity": "high"
  }'
```

## Database Schema

### Users Collection

```json
{
  "_id": ObjectId,
  "username": "string",
  "password": "string (hashed)",
  "role": "user|dispatcher|driver|hospital",
  "full_name": "string",
  "phone": "string",
  "created_at": "ISODate"
}
```

### Incidents Collection (Updated)

```json
{
  "_id": ObjectId,
  "incident_id": "uuid",
  "caller_name": "string (from authenticated user)",
  "caller_phone": "string (from user profile)",
  "lat": 12.34,
  "lon": 56.78,
  "severity": "high",
  "status": "reported",
  "created_time": "ISODate",
  "created_by": "username",  // NEW
  "user_role": "user",       // NEW
  // ... other fields
}
```

## Testing the System

### Test Flow 1: Register & Login

1. Open FastAPI docs: `http://localhost:8000/docs`
2. Register new user via `/register`
3. Navigate to login page: `http://localhost:8000/`
4. Login with new credentials
5. Verify redirect to user.html with token

### Test Flow 2: Emergency Booking

1. Login as `user1` / `pass123`
2. Click emergency button
3. Check network tab - Authorization header present
4. Verify incident created with username (not "Anonymous")
5. Check MongoDB - incident has `created_by` field

### Test Flow 3: No Token Access

1. Try accessing `http://localhost:8000/static/user.html` directly
2. Should see authentication error
3. Redirects to login

## Configuration

### Token Expiration

Edit in `main_merged.py`:

```python
ACCESS_TOKEN_EXPIRE_MINUTES = 60  # Change to desired minutes
```

### Secret Key (Production)

**IMPORTANT**: Change the secret key in production:

```python
SECRET_KEY = "your-super-secret-production-key-here"
```

## Security Notes

⚠️ **Current Implementation**

- Token passed via URL query parameter (simple implementation)
- Good for MVP/development
- Client-side token storage in sessionStorage

🔒 **Production Recommendations**

1. Use httpOnly cookies instead of URL tokens
2. Implement refresh tokens
3. Add rate limiting on login endpoint
4. Enable HTTPS only
5. Add CSRF protection
6. Implement password reset flow
7. Add account lockout after failed attempts
8. Use environment variables for secrets

## Benefits of This Update

✅ **Security**

- No anonymous access
- All actions tracked to user accounts
- Secure password storage
- Token-based authentication

✅ **Accountability**

- Every incident linked to a user
- Audit trail with `created_by` field
- Role-based access control

✅ **User Experience**

- Beautiful, modern login interface
- Clear error messages
- Smooth animations
- Mobile responsive

✅ **Flexibility**

- Easy user registration via API
- Support for multiple user roles
- MongoDB Atlas cloud storage
- Swagger UI for testing

## Troubleshooting

### Issue: "Invalid credentials or role"

- Verify username, password, and role match
- Check MongoDB users collection
- Ensure role is one of: user, dispatcher, driver, hospital

### Issue: "Token has expired"

- Token expired after 60 minutes
- Login again to get new token

### Issue: "Not authenticated" on user.html

- Ensure you logged in properly
- Check token exists in URL
- Check browser console for errors

### Issue: Default users not created

- Check MongoDB connection
- Restart FastAPI server
- Check startup logs for "✅ Default users created"

## Future Enhancements

- [ ] Password reset via email
- [ ] Two-factor authentication
- [ ] User profile management page
- [ ] Admin panel for user management
- [ ] OAuth integration (Google, Facebook)
- [ ] Session management dashboard
- [ ] Activity logs and audit trails

## Summary

This update transforms the AmbuHelp MVP from an anonymous system to a fully authenticated platform. All emergency bookings are now tied to verified users, providing accountability and security. The system uses industry-standard JWT tokens and Argon2 password hashing, with all user data stored securely in MongoDB Atlas.

**No more anonymous users** - only manually registered users via FastAPI Swagger or MongoDB Atlas can access the emergency booking portal!
