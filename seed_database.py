"""
Script to seed the MongoDB database with test data for AmbuHelp MVP
Run this script to populate your database with sample incidents, vehicles, hospitals, and users
"""
import asyncio
import uuid
from datetime import datetime, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import random

# Database connection
MONGO_URL = "mongodb+srv://myAppUser:srShCeFSselnJF10@cluster0.s1rpm.mongodb.net/ambuhelp?retryWrites=true&w=majority"
DB_NAME = "ambuhelp"

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# Sample data
HOSPITALS = [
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
    },
    {
        "hospital_id": "H002",
        "name": "St. Mary's Medical Center",
        "lat": 12.9352,
        "lon": 77.6245,
        "address": "Indiranagar, Bangalore",
        "specialties": ["Pediatrics", "Orthopedics", "Emergency"],
        "beds_available": 15,
        "beds_total": 50,
        "contact": "+91-80-2345-6789"
    },
    {
        "hospital_id": "H003",
        "name": "Apollo Specialty Hospital",
        "lat": 12.9141,
        "lon": 77.6430,
        "address": "Koramangala, Bangalore",
        "specialties": ["Cardiology", "Neurology", "Oncology"],
        "beds_available": 32,
        "beds_total": 100,
        "contact": "+91-80-3456-7890"
    },
    {
        "hospital_id": "H004",
        "name": "Manipal Hospital",
        "lat": 13.0170,
        "lon": 77.5653,
        "address": "HAL Airport Road, Bangalore",
        "specialties": ["Trauma", "Cardiology", "Emergency", "ICU"],
        "beds_available": 22,
        "beds_total": 75,
        "contact": "+91-80-4567-8901"
    }
]

VEHICLES = [
    {
        "vehicle_id": "AMB001",
        "driver_name": "Ravi Kumar",
        "driver_phone": "+91-9876543210",
        "lat": 12.9716,
        "lon": 77.5946,
        "status": "available",
        "available": True,
        "type": "ALS",
        "equipment": ["ECG", "Defibrillator", "Ventilator", "IV Setup"]
    },
    {
        "vehicle_id": "AMB002",
        "driver_name": "Suresh Reddy",
        "driver_phone": "+91-9876543211",
        "lat": 12.9352,
        "lon": 77.6245,
        "status": "available",
        "available": True,
        "type": "BLS",
        "equipment": ["Oxygen", "Stretcher", "First Aid"]
    },
    {
        "vehicle_id": "AMB003",
        "driver_name": "Deepak Singh",
        "driver_phone": "+91-9876543212",
        "lat": 12.9141,
        "lon": 77.6430,
        "status": "busy",
        "available": False,
        "type": "ALS",
        "equipment": ["ECG", "Defibrillator", "Ventilator", "IV Setup"]
    },
    {
        "vehicle_id": "AMB004",
        "driver_name": "Manjunath K",
        "driver_phone": "+91-9876543213",
        "lat": 13.0170,
        "lon": 77.5653,
        "status": "available",
        "available": True,
        "type": "BLS",
        "equipment": ["Oxygen", "Stretcher", "First Aid"]
    }
]

USERS = [
    {
        "username": "admin",
        "email": "admin@ambuhelp.com",
        "password": "admin123",
        "role": "admin"
    },
    {
        "username": "dispatcher1",
        "email": "dispatch@ambuhelp.com",
        "password": "dispatch123",
        "role": "dispatcher"
    },
    {
        "username": "driver1",
        "email": "ravi@ambuhelp.com",
        "password": "driver123",
        "role": "driver"
    },
    {
        "username": "hospital1",
        "email": "cityhospital@ambuhelp.com",
        "password": "hospital123",
        "role": "hospital"
    }
]

EMERGENCY_TYPES = ["cardiac", "accident", "respiratory", "stroke", "trauma", "other"]
SEVERITIES = ["critical", "high", "medium", "low"]
STATUSES = ["reported", "dispatched", "in_transit", "arrived", "completed"]

def generate_vitals(severity):
    """Generate realistic vitals based on severity"""
    if severity == "critical":
        return {
            "heart_rate": random.randint(120, 160),
            "blood_pressure": f"{random.randint(160, 200)}/{random.randint(95, 120)}",
            "spo2": random.randint(85, 94),
            "temperature": round(random.uniform(99.5, 102), 1),
            "consciousness": random.choice(["Alert", "Drowsy", "Unresponsive"]),
            "respiratory_rate": random.randint(25, 35)
        }
    elif severity == "high":
        return {
            "heart_rate": random.randint(90, 120),
            "blood_pressure": f"{random.randint(130, 160)}/{random.randint(80, 95)}",
            "spo2": random.randint(92, 95),
            "temperature": round(random.uniform(98.6, 99.5), 1),
            "consciousness": "Alert",
            "respiratory_rate": random.randint(20, 25)
        }
    else:
        return {
            "heart_rate": random.randint(70, 90),
            "blood_pressure": f"{random.randint(115, 130)}/{random.randint(70, 80)}",
            "spo2": random.randint(96, 99),
            "temperature": round(random.uniform(98.3, 98.8), 1),
            "consciousness": "Alert",
            "respiratory_rate": random.randint(14, 20)
        }

def generate_incidents(count=10):
    """Generate sample incidents with realistic data"""
    incidents = []
    names = ["Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sunita Reddy", "Vikram Singh", 
             "Anjali Mehta", "Karthik Rao", "Deepika Nair", "Sanjay Gupta", "Meera Iyer"]
    
    for i in range(count):
        incident_id = str(uuid.uuid4())
        severity = random.choice(SEVERITIES)
        emergency_type = random.choice(EMERGENCY_TYPES)
        status = random.choice(STATUSES) if i < count - 3 else random.choice(["reported", "dispatched", "in_transit"])
        
        # Random location within Bangalore
        lat = 12.9716 + random.uniform(-0.1, 0.1)
        lon = 77.5946 + random.uniform(-0.1, 0.1)
        
        incident = {
            "incident_id": incident_id,
            "caller_name": names[i % len(names)],
            "caller_phone": f"+91-98765432{10+i:02d}",
            "lat": lat,
            "lon": lon,
            "severity": severity,
            "emergency_type": emergency_type,
            "status": status,
            "created_time": datetime.utcnow() - timedelta(minutes=random.randint(5, 120)),
            "created_by": "anonymous",
            "user_role": "user",
            "vitals": generate_vitals(severity),
            "symptoms": f"{emergency_type.title()} emergency - immediate attention required",
            "patient_age": random.randint(18, 85),
            "patient_gender": random.choice(["male", "female"])
        }
        
        # Add vehicle and hospital if dispatched
        if status in ["dispatched", "in_transit", "arrived", "completed"]:
            incident["assigned_vehicle"] = random.choice(VEHICLES)["vehicle_id"]
            incident["assigned_hospital"] = random.choice(HOSPITALS)["hospital_id"]
            incident["eta_minutes"] = random.randint(5, 25)
        
        incidents.append(incident)
    
    return incidents

async def seed_database():
    """Seed the database with test data"""
    print("🌱 Starting database seeding...")
    
    # Connect to MongoDB
    client = AsyncIOMotorClient(MONGO_URL, tlsAllowInvalidCertificates=True)
    db = client[DB_NAME]
    
    # Clear existing data
    print("\n🗑️  Clearing existing data...")
    await db.users.delete_many({})
    await db.vehicles.delete_many({})
    await db.hospitals.delete_many({})
    await db.incidents.delete_many({})
    
    # Insert users
    print("\n👥 Inserting users...")
    users_to_insert = []
    for user in USERS:
        hashed_password = pwd_context.hash(user["password"])
        users_to_insert.append({
            "username": user["username"],
            "email": user["email"],
            "hashed_password": hashed_password,
            "role": user["role"],
            "created_at": datetime.utcnow()
        })
    
    await db.users.insert_many(users_to_insert)
    print(f"✅ Inserted {len(users_to_insert)} users")
    for user in USERS:
        print(f"   • {user['username']} / {user['password']} ({user['role']})")
    
    # Insert hospitals
    print("\n🏥 Inserting hospitals...")
    await db.hospitals.insert_many(HOSPITALS)
    print(f"✅ Inserted {len(HOSPITALS)} hospitals")
    for hospital in HOSPITALS:
        print(f"   • {hospital['name']} - {hospital['beds_available']}/{hospital['beds_total']} beds")
    
    # Insert vehicles
    print("\n🚑 Inserting vehicles...")
    await db.vehicles.insert_many(VEHICLES)
    print(f"✅ Inserted {len(VEHICLES)} vehicles")
    for vehicle in VEHICLES:
        print(f"   • {vehicle['vehicle_id']} - {vehicle['driver_name']} ({vehicle['status']}, {vehicle['type']})")
    
    # Insert incidents
    print("\n🚨 Inserting incidents...")
    incidents = generate_incidents(15)
    await db.incidents.insert_many(incidents)
    print(f"✅ Inserted {len(incidents)} incidents")
    
    # Count by status
    status_counts = {}
    for incident in incidents:
        status = incident["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    
    for status, count in status_counts.items():
        print(f"   • {status}: {count}")
    
    print("\n✅ Database seeding completed successfully!")
    print("\n📊 Summary:")
    print(f"   • Total Users: {len(USERS)}")
    print(f"   • Total Hospitals: {len(HOSPITALS)}")
    print(f"   • Total Vehicles: {len(VEHICLES)}")
    print(f"   • Total Incidents: {len(incidents)}")
    print(f"   • Incoming Patients (reported/dispatched/in_transit): {sum(1 for i in incidents if i['status'] in ['reported', 'dispatched', 'in_transit'])}")
    
    print("\n🔐 Login Credentials:")
    print("   Admin:      admin / admin123")
    print("   Dispatcher: dispatcher1 / dispatch123")
    print("   Driver:     driver1 / driver123")
    print("   Hospital:   hospital1 / hospital123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
