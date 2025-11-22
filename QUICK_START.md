# 🚀 Quick Start Guide - AmbuHelp Authentication System

## Installation & Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the Server

```bash
python main_merged.py
# or
uvicorn main_merged:app --reload --host 0.0.0.0 --port 8000
```

### 3. Access the System

- **Login Portal**: http://localhost:8000/
- **API Docs (Swagger)**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## 🔑 Default Test Accounts

| Username    | Password | Role       | Purpose                               |
| ----------- | -------- | ---------- | ------------------------------------- |
| dispatcher1 | pass123  | dispatcher | View all incidents, dispatch vehicles |
| driver1     | pass123  | driver     | View assigned trips                   |
| hospital1   | pass123  | hospital   | Receive patients                      |
| user1       | pass123  | user       | Emergency booking                     |

---

## 📝 User Registration Methods

### Method 1: FastAPI Swagger UI (Recommended)

1. Go to http://localhost:8000/docs
2. Find **POST /register** endpoint
3. Click "Try it out"
4. Fill in the form:

```json
{
  "username": "alice",
  "password": "mypassword123",
  "role": "user",
  "full_name": "Alice Johnson",
  "phone": "9876543210"
}
```

5. Click "Execute"
6. User created in MongoDB Atlas!

### Method 2: cURL Command

```bash
curl -X POST "http://localhost:8000/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "bob",
    "password": "bobsecure456",
    "role": "user",
    "full_name": "Bob Smith",
    "phone": "9123456780"
  }'
```

### Method 3: Direct MongoDB Atlas Entry

1. Login to MongoDB Atlas
2. Navigate to your cluster → Collections → ambuhelp → users
3. Click "Insert Document"
4. **NOTE**: Must use hashed password from /register endpoint!

---

## 🎯 Testing Authentication

### Test 1: Login Flow

```
1. Open http://localhost:8000/
2. Login with: user1 / pass123 / User
3. ✅ Should redirect to /static/user.html?token=<JWT>
4. ✅ Should see username displayed
5. ✅ Should see logout button
```

### Test 2: Emergency Booking (Authenticated)

```
1. Login as user1
2. Click "🚨 Emergency Ambulance" button
3. ✅ Request includes Authorization header
4. ✅ Incident created with your username (not "Anonymous")
5. Check MongoDB: incidents collection should have "created_by" field
```

### Test 3: Blocked Anonymous Access

```
1. Try accessing http://localhost:8000/static/user.html directly
2. ✅ Should show "🔒 Authentication Required" message
3. ✅ Should have "Go to Login" button
```

### Test 4: Token Expiration

```
1. Login and wait 60+ minutes
2. Try to create incident
3. ✅ Should get "Token has expired" error
4. ✅ Must login again
```

---

## 🔧 API Testing with cURL

### Get JWT Token (Login)

```bash
# Login returns token in redirect URL
# Use browser network tab or Postman to capture token

# Example token (yours will be different):
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Create Incident (Authenticated)

```bash
curl -X POST "http://localhost:8000/incident" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "caller_name": "Test User",
    "caller_phone": "9876543210",
    "lat": 12.9716,
    "lon": 77.5946,
    "severity": "high"
  }'
```

### Get All Incidents

```bash
curl -X GET "http://localhost:8000/incidents" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🎨 User Roles

| Role           | Access                                | Dashboard     |
| -------------- | ------------------------------------- | ------------- |
| **user**       | Emergency booking only                | user.html     |
| **dispatcher** | View all incidents, dispatch vehicles | index.html    |
| **driver**     | View assigned trips, update status    | driver.html   |
| **hospital**   | Receive patients, view incoming       | hospital.html |

---

## 🐛 Troubleshooting

### Error: "Invalid credentials or role"

**Solution**:

- Check username spelling
- Verify password is correct
- Ensure role matches user's registered role

### Error: "Not authenticated"

**Solution**:

- Check if token is in URL: `?token=...`
- Token may have expired (60 min)
- Clear sessionStorage and login again

### Error: "User not found"

**Solution**:

- User doesn't exist in MongoDB
- Register user via /register endpoint
- Check MongoDB Atlas connection

### Can't create incident

**Solution**:

- Must be logged in as "user" role
- Check Authorization header in request
- Verify token is valid (not expired)

### Default users not showing

**Solution**:

```bash
# Restart server to trigger startup event
python main_merged.py

# Check logs for:
# ✅ Default users created
```

---

## 📊 Verify in MongoDB Atlas

### Check Users Collection

```javascript
// In MongoDB Atlas Console
db.users.find();

// Should see 4 default users
// All passwords should be hashed (starting with $argon2)
```

### Check Incidents with User Tracking

```javascript
db.incidents.find()

// Should see:
{
  "incident_id": "...",
  "caller_name": "user1",  // ✅ Not "Anonymous"
  "created_by": "user1",   // ✅ New field
  "user_role": "user",     // ✅ New field
  // ... other fields
}
```

---

## 🎓 Quick Commands

### Register New User

```bash
curl -X POST http://localhost:8000/register \
  -H "Content-Type: application/json" \
  -d '{"username":"newuser","password":"pass123","role":"user"}'
```

### View API Documentation

```bash
open http://localhost:8000/docs
```

### Check Server Health

```bash
curl http://localhost:8000/vehicles
```

### View All Users (MongoDB)

1. Go to MongoDB Atlas
2. Select cluster → Browse Collections
3. Database: ambuhelp
4. Collection: users

---

## 🔐 Security Best Practices

✅ **DO**

- Change SECRET_KEY before production
- Use HTTPS in production
- Implement rate limiting
- Add password strength requirements
- Enable CORS properly

❌ **DON'T**

- Share JWT tokens
- Use default passwords in production
- Commit SECRET_KEY to git
- Allow anonymous access
- Store passwords in plain text

---

## 📱 Mobile Testing

Login page is responsive! Test on:

- iPhone (Safari)
- Android (Chrome)
- Tablet devices

**Tip**: Use Chrome DevTools → Device toolbar to simulate mobile devices

---

## 🎉 Success Checklist

- [ ] Server starts without errors
- [ ] Can access login page at http://localhost:8000/
- [ ] Can login with default credentials
- [ ] Token appears in URL after login
- [ ] Username displays in user portal
- [ ] Emergency button works
- [ ] Incident created with username (not Anonymous)
- [ ] Can register new users via Swagger
- [ ] New users can login immediately
- [ ] MongoDB shows users and incidents collections

---

## 📚 Need Help?

- **Documentation**: See AUTHENTICATION_UPDATE.md
- **API Reference**: http://localhost:8000/docs
- **MongoDB Atlas**: Check your cluster dashboard
- **Logs**: Check terminal where server is running

**Status**: ✅ Anonymous access removed! All users must authenticate via login portal or MongoDB Atlas entries.
