# AmbuHelp - Test Data for API Testing

## 🚀 Quick Start: Open Swagger UI

**URL**: http://localhost:8000/docs

---

## 1️⃣ TEST USER REGISTRATION

### Endpoint: `POST /register`

Create a new user account.

**Test Data 1 - New User:**

```json
{
  "username": "testuser1",
  "email": "test@example.com",
  "password": "Test123!",
  "role": "user"
}
```

**Test Data 2 - New Dispatcher:**

```json
{
  "username": "dispatcher2",
  "email": "dispatch2@ambuhelp.com",
  "password": "Dispatch456!",
  "role": "dispatcher"
}
```

**Expected Response:**

```json
{
  "message": "User registered successfully",
  "username": "testuser1"
}
```

---

## 2️⃣ TEST USER LOGIN

### Endpoint: `POST /login`

Get JWT token for authentication.

**Test Data 1 - Admin Login:**

```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Test Data 2 - Dispatcher Login:**

```json
{
  "username": "dispatcher1",
  "password": "dispatch123"
}
```

**Test Data 3 - Driver Login:**

```json
{
  "username": "driver1",
  "password": "driver123"
}
```

**Expected Response:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "username": "admin",
  "role": "admin"
}
```

**⚠️ IMPORTANT**: Copy the `access_token` value and click the 🔒 "Authorize" button at the top of Swagger UI. Paste the token there.

---

## 3️⃣ TEST EMERGENCY INCIDENT CREATION

### Endpoint: `POST /incident`

Create a new emergency incident (NO AUTH REQUIRED).

**Test Data 1 - Critical Cardiac Emergency:**

```json
{
  "caller_name": "Rajesh Kumar",
  "caller_phone": "+91-9876543210",
  "lat": 12.9716,
  "lon": 77.5946,
  "severity": "critical"
}
```

**Test Data 2 - High Priority Accident:**

```json
{
  "caller_name": "Priya Sharma",
  "caller_phone": "+91-9876543211",
  "lat": 12.9352,
  "lon": 77.6245,
  "severity": "high"
}
```

**Test Data 3 - Medium Priority Health Issue:**

```json
{
  "caller_name": "Amit Patel",
  "caller_phone": "+91-9876543212",
  "lat": 12.9141,
  "lon": 77.643,
  "severity": "medium"
}
```

**Test Data 4 - Your Current Location (Bangalore):**

```json
{
  "caller_name": "Test Emergency",
  "caller_phone": "+91-9999999999",
  "lat": 12.9716,
  "lon": 77.5946,
  "severity": "high"
}
```

**Expected Response:**

```json
{
  "id": "8bf659ee-ab19-481f-a148-7c926cad268b",
  "status": "reported"
}
```

**📝 Copy the `id` value** - you'll need it for the next step!

---

## 4️⃣ TEST AMBULANCE DISPATCH

### Endpoint: `POST /dispatch/{incident_id}`

Dispatch an ambulance to an incident.

**How to use:**

1. Use the `id` from the incident you just created
2. Replace `{incident_id}` in the URL with that ID
3. Click "Execute"

**Example:**

- If your incident ID is: `8bf659ee-ab19-481f-a148-7c926cad268b`
- The URL becomes: `/dispatch/8bf659ee-ab19-481f-a148-7c926cad268b`

**Expected Response:**

```json
{
  "vehicle_id": "AMB001",
  "eta_s": 540,
  "eta_m": 9,
  "hospital": "City General Hospital",
  "hospital_lat": 12.9716,
  "hospital_lon": 77.5946,
  "route_steps": [
    [12.9716, 77.5946],
    [12.9352, 77.6245],
    [12.9716, 77.5946]
  ],
  "driver_name": "Ravi Kumar",
  "vehicle_type": "ALS"
}
```

---

## 5️⃣ TEST GET ALL INCIDENTS

### Endpoint: `GET /incidents`

View all incidents in the system.

**No parameters needed** - just click "Execute"

**Expected Response:**

```json
{
  "incidents": [
    {
      "incident_id": "8bf659ee-ab19-481f-a148-7c926cad268b",
      "caller_name": "Rajesh Kumar",
      "caller_phone": "+91-9876543210",
      "lat": 12.9716,
      "lon": 77.5946,
      "severity": "critical",
      "status": "vehicle_assigned",
      "vehicle_id": "AMB001",
      "hospital": "City General Hospital",
      "created_time": "2025-11-15T10:30:00",
      "eta_s": 540
    }
  ]
}
```

---

## 6️⃣ TEST GET INCIDENT DETAILS

### Endpoint: `GET /incident/{incident_id}/details`

Get detailed info about a specific incident.

**Example:**

- Use an incident ID from the incidents list
- Replace `{incident_id}` with the actual ID

**Expected Response:**

```json
{
  "incident_id": "8bf659ee-ab19-481f-a148-7c926cad268b",
  "caller_name": "Rajesh Kumar",
  "status": "vehicle_assigned",
  "vehicle_id": "AMB001",
  "hospital": "City General Hospital",
  "eta_s": 540,
  "severity": "critical",
  "created_time": "2025-11-15T10:30:00"
}
```

---

## 7️⃣ TEST UPDATE INCIDENT STATUS

### Endpoint: `PATCH /incident/{incident_id}/status`

Update the status of an incident.

**Test Data 1 - Mark as In Transit:**

```json
{
  "status": "in_transit"
}
```

**Test Data 2 - Mark as Arrived:**

```json
{
  "status": "arrived"
}
```

**Test Data 3 - Mark as Completed:**

```json
{
  "status": "completed"
}
```

**Valid Status Values:**

- `reported` - Initial state
- `vehicle_assigned` - After dispatch
- `in_transit` - Ambulance on the way
- `arrived` - Reached patient
- `completed` - Mission complete

**Expected Response:**

```json
{
  "message": "Status updated",
  "status": "in_transit"
}
```

---

## 8️⃣ TEST UPDATE INCIDENT DETAILS

### Endpoint: `PATCH /incident/{incident_id}/details`

Add patient information to an incident.

**Test Data 1 - Cardiac Patient:**

```json
{
  "patient_name": "Rajesh Kumar",
  "patient_age": 45,
  "patient_gender": "male",
  "symptoms": "Severe chest pain, shortness of breath, sweating",
  "medical_history": "Hypertension, family history of heart disease"
}
```

**Test Data 2 - Accident Victim:**

```json
{
  "patient_name": "Priya Sharma",
  "patient_age": 28,
  "patient_gender": "female",
  "symptoms": "Head injury, multiple lacerations, unconscious",
  "medical_history": "No known allergies"
}
```

**Test Data 3 - Elderly Patient:**

```json
{
  "patient_name": "Ramesh Iyer",
  "patient_age": 72,
  "patient_gender": "male",
  "symptoms": "Difficulty breathing, chest tightness",
  "medical_history": "Diabetes, COPD, previous heart attack"
}
```

**Expected Response:**

```json
{
  "message": "Details updated"
}
```

---

## 9️⃣ TEST GET ALL VEHICLES

### Endpoint: `GET /vehicles`

View all ambulances and their status.

**No parameters needed** - just click "Execute"

**Expected Response:**

```json
{
  "vehicles": [
    {
      "vehicle_id": "AMB001",
      "driver_name": "Ravi Kumar",
      "driver_phone": "+91-9876543210",
      "lat": 12.9716,
      "lon": 77.5946,
      "status": "available",
      "available": true,
      "type": "ALS",
      "equipment": ["ECG", "Defibrillator", "Ventilator", "IV Setup"]
    }
  ]
}
```

---

## 🔟 TEST GET ALL HOSPITALS

### Endpoint: `GET /hospitals`

View all hospitals and their bed availability.

**No parameters needed** - just click "Execute"

**Expected Response:**

```json
{
  "hospitals": [
    {
      "hospital_id": "H001",
      "name": "City General Hospital",
      "lat": 12.9716,
      "lon": 77.5946,
      "address": "MG Road, Bangalore",
      "specialties": ["Cardiology", "Neurology", "Trauma", "Emergency"],
      "beds_available": 28,
      "beds_total": 80,
      "contact": "+91-80-1234-5678"
    }
  ]
}
```

---

## 🔄 COMPLETE WORKFLOW TEST

### Step-by-step integration test:

1. **Create Emergency Incident**

   - Go to `POST /incident`
   - Use Test Data 1 (Cardiac Emergency)
   - Copy the returned `id`

2. **Dispatch Ambulance**

   - Go to `POST /dispatch/{incident_id}`
   - Paste the incident ID
   - Execute
   - Note the `vehicle_id` and `eta_m`

3. **Check Frontend**

   - Open: http://localhost:8000/static/emergency.html
   - Click "Call Ambulance"
   - Fill in the same details
   - Confirm ambulance is dispatched

4. **Update Status to In Transit**

   - Go to `PATCH /incident/{incident_id}/status`
   - Use: `{"status": "in_transit"}`
   - Execute

5. **Add Patient Details**

   - Go to `PATCH /incident/{incident_id}/details`
   - Use Test Data 1 (Cardiac Patient)
   - Execute

6. **Verify on Hospital Dashboard**

   - Open: http://localhost:8000/static/hospital_new.html
   - Check if the patient appears with vitals

7. **View All Incidents**

   - Go to `GET /incidents`
   - Confirm your incident is listed
   - Check status is "in_transit"

8. **Complete the Incident**
   - Go to `PATCH /incident/{incident_id}/status`
   - Use: `{"status": "completed"}`
   - Execute

---

## 📍 LOCATION TEST DATA (Bangalore)

**Different areas in Bangalore for testing:**

**MG Road Area:**

```json
{ "lat": 12.9716, "lon": 77.5946 }
```

**Indiranagar:**

```json
{ "lat": 12.9784, "lon": 77.6408 }
```

**Koramangala:**

```json
{ "lat": 12.9352, "lon": 77.6245 }
```

**Whitefield:**

```json
{ "lat": 12.9698, "lon": 77.7499 }
```

**Electronic City:**

```json
{ "lat": 12.8456, "lon": 77.6603 }
```

---

## 🧪 EDGE CASE TESTING

### Test 1: Duplicate User Registration

Try registering the same username twice - should get error.

### Test 2: Invalid Login

```json
{
  "username": "admin",
  "password": "wrongpassword"
}
```

Expected: Authentication error

### Test 3: Invalid Location

```json
{
  "caller_name": "Test",
  "caller_phone": "+91-9999999999",
  "lat": 999,
  "lon": 999,
  "severity": "high"
}
```

Should still work but may have routing issues.

### Test 4: Dispatch to Non-existent Incident

Try: `POST /dispatch/fake-incident-id`
Expected: "Incident not found" error

---

## 📊 MONITORING TIPS

1. **Check Server Logs**

   - Watch the terminal running uvicorn
   - Look for request logs and any errors

2. **Check WebSocket Connection**

   - Open browser console (F12)
   - Look for "WebSocket connected" message

3. **Verify MongoDB**

   - Check incidents collection after creating incidents
   - Verify vehicles status changes after dispatch

4. **Test Real-time Updates**
   - Open multiple browser tabs
   - Create incident in Swagger
   - Watch it appear in dashboards

---

## ✅ SUCCESS INDICATORS

After testing, you should see:

✅ New incidents created with valid IDs  
✅ Ambulances dispatched successfully  
✅ ETA calculated and returned  
✅ Route steps array populated  
✅ Status updates reflected immediately  
✅ Frontend shows dispatched ambulances  
✅ Hospital dashboard updates with new patients  
✅ WebSocket delivers real-time updates  
✅ Progress bar moves on tracking screen  
✅ Map shows ambulance movement

---

## 🐛 TROUBLESHOOTING

**If dispatch fails:**

- Check if vehicles have `"available": true`
- Run: `python3.13 seed_database.py` to reset data

**If WebSocket disconnects:**

- Server may have restarted
- Refresh the page

**If no hospitals found:**

- Re-seed database
- Check MongoDB connection

---

**Happy Testing! 🚀**
