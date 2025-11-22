# main_merged.py
import uuid
import json
import asyncio
from datetime import datetime, timedelta
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Form, HTTPException, Depends, Header
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import httpx
import numpy as np
from sklearn.linear_model import LinearRegression
from bson import ObjectId
import jwt
from typing import Optional

# ---------------- Config ----------------
MONGO_URL = "mongodb+srv://myAppUser:srShCeFSselnJF10@cluster0.s1rpm.mongodb.net/ambuhelp?retryWrites=true&w=majority"
DB_NAME = "ambuhelp"
SECRET_KEY = "supersecretkey"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# ---------------- App ----------------
app = FastAPI()
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
security = HTTPBearer(auto_error=False)

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- MongoDB ----------------
import ssl
client = AsyncIOMotorClient(MONGO_URL, tlsAllowInvalidCertificates=True)
db = client[DB_NAME]
vehicles_col = db["vehicles"]
incidents_col = db["incidents"]
hospitals_col = db["hospitals"]
trip_logs_col = db["trip_logs"]
users_col = db["users"]

# ---------------- Helpers ----------------
def serialize_doc(obj):
    if isinstance(obj, list):
        return [serialize_doc(i) for i in obj]
    if isinstance(obj, dict):
        clean = {}
        for k, v in obj.items():
            if isinstance(v, ObjectId):
                clean[k] = str(v)
            elif isinstance(v, datetime):
                clean[k] = v.isoformat()
            elif isinstance(v, (dict, list)):
                clean[k] = serialize_doc(v)
            else:
                clean[k] = v
        return clean
    return obj

def hash_password(pw: str) -> str:
    return pwd_context.hash(pw)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
    """Verify JWT token and return payload"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dependency to get current authenticated user"""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = credentials.credentials
    payload = verify_token(token)
    username = payload.get("sub")
    
    if not username:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await users_col.find_one({"username": username})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user

async def get_optional_user(authorization: Optional[str] = Header(None)):
    """Optional authentication - returns user if token present, None otherwise"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.replace("Bearer ", "")
    try:
        payload = verify_token(token)
        username = payload.get("sub")
        if username:
            user = await users_col.find_one({"username": username})
            return user
    except:
        pass
    return None

# ---------------- Authentication with MongoDB ----------------
async def authenticate_user(username: str, password: str, role: str):
    """Authenticate user from MongoDB users collection"""
    user = await users_col.find_one({"username": username, "role": role})
    if not user:
        return False
    if not verify_password(password, user["password"]):
        return False
    return user

# ---------------- Registration Model ----------------
class UserRegistration(BaseModel):
    username: str
    password: str
    role: str
    full_name: str = None
    phone: str = None

@app.post("/register")
async def register_user(user: UserRegistration):
    """Register a new user via API or Swagger - stores in MongoDB"""
    # Check if user exists
    existing = await users_col.find_one({"username": user.username})
    if existing:
        return {"error": "Username already exists"}
    
    # Validate role
    if user.role not in ["dispatcher", "driver", "hospital", "user"]:
        return {"error": "Invalid role. Must be: dispatcher, driver, hospital, or user"}
    
    # Hash password and store
    hashed_pw = hash_password(user.password)
    user_doc = {
        "username": user.username,
        "password": hashed_pw,
        "role": user.role,
        "full_name": user.full_name or user.username,
        "phone": user.phone or "N/A",
        "created_at": datetime.utcnow()
    }
    
    await users_col.insert_one(user_doc)
    return {"message": "User registered successfully", "username": user.username, "role": user.role}

# ---------------- Models ----------------
class Vehicle(BaseModel):
    vehicle_id: str
    name: str
    lat: float
    lon: float
    available: bool = True

class Incident(BaseModel):
    caller_name: str
    caller_phone: str
    lat: float
    lon: float
    severity: str
    hospital: str = None
    hospital_lat: float = None
    hospital_lon: float = None

# ---------------- Frontend ----------------
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def root():
    return FileResponse("static/login.html")

# ---------------- Login ----------------
@app.post("/login")
async def login(username: str = Form(...), password: str = Form(...), role: str = Form(...)):
    user = await authenticate_user(username, password, role)
    if not user:
        return RedirectResponse(url="/?error=Invalid+credentials+or+role", status_code=302)
    
    # Create access token
    access_token = create_access_token(data={"sub": username, "role": role})
    
    role_redirect = {
        "dispatcher": "/static/index.html",
        "driver": "/static/driver.html",
        "hospital": "/static/hospital.html",
        "user": "/static/user.html"
    }
    
    # Redirect with token in query (for simple implementation)
    # In production, use httpOnly cookies
    redirect_url = f"{role_redirect.get(role, '/static/user.html')}?token={access_token}"
    return RedirectResponse(url=redirect_url, status_code=302)

# ---------------- Vehicle API ----------------
@app.post("/vehicle/update")
async def update_vehicle(vehicle: Vehicle):
    await vehicles_col.update_one({"vehicle_id": vehicle.vehicle_id}, {"$set": vehicle.dict()}, upsert=True)
    return {"ok": True}

@app.get("/vehicles")
async def get_vehicles():
    docs = await vehicles_col.find().to_list(None)
    return {"vehicles": serialize_doc(docs)}

@app.get("/hospitals")
async def get_hospitals():
    """Get all hospitals"""
    docs = await hospitals_col.find().to_list(None)
    return {"hospitals": serialize_doc(docs)}

# ---------------- Incident API ----------------
@app.post("/incident")
async def create_incident(incident: Incident, current_user: dict = Depends(get_optional_user)):
    """Create incident - accepts both authenticated and anonymous calls"""
    incident_id = str(uuid.uuid4())
    doc = incident.dict()
    doc["incident_id"] = incident_id
    doc["status"] = "reported"
    doc["created_time"] = datetime.utcnow()
    doc["created_by"] = current_user.get("username") if current_user else "anonymous"
    doc["user_role"] = current_user.get("role") if current_user else "user"
    await incidents_col.insert_one(doc)
    return {"id": incident_id, "status": "reported"}

@app.post("/incident/update_status")
async def update_incident_status(incident_id: str, status: str, current_user: dict = Depends(get_optional_user)):
    """Update incident status - authentication optional for backward compatibility"""
    update_data = {"status": status}
    if current_user:
        update_data["updated_by"] = current_user.get("username")
        update_data["updated_at"] = datetime.utcnow()
    await incidents_col.update_one({"incident_id": incident_id}, {"$set": update_data})
    return {"ok": True}

@app.patch("/incident/{incident_id}/details")
async def update_incident_details(incident_id: str, details: dict, current_user: dict = Depends(get_current_user)):
    """Update incident with patient details after dispatch"""
    update_data = {
        "patient_name": details.get("patient_name"),
        "contact_number": details.get("contact_number"),
        "medical_condition": details.get("medical_condition"),
        "additional_notes": details.get("additional_notes"),
        "details_updated_at": datetime.utcnow(),
        "details_updated_by": current_user.get("username")
    }
    await incidents_col.update_one({"incident_id": incident_id}, {"$set": update_data})
    return {"ok": True, "message": "Details updated successfully"}

@app.get("/incidents")
async def get_incidents(current_user: dict = Depends(get_optional_user)):
    """Get all incidents - authentication optional"""
    docs = await incidents_col.find().to_list(None)
    return {"incidents": serialize_doc(docs)}

# ---------------- Bootstrap Data ----------------
@app.on_event("startup")
async def startup_data():
    # Initialize default hospital
    existing = await hospitals_col.find_one()
    if not existing:
        await hospitals_col.insert_one({"name": "City Hospital", "lat": 12.9716, "lon": 77.5946})
    
    # Initialize default vehicle
    existing_vehicle = await vehicles_col.find_one()
    if not existing_vehicle:
        await vehicles_col.insert_one({"vehicle_id": "V100", "name": "Ambulance 1", "lat": 12.9718, "lon": 77.5948, "available": True})
    
    # Initialize default users if none exist
    user_count = await users_col.count_documents({})
    if user_count == 0:
        default_users = [
            {"username": "dispatcher1", "password": hash_password("pass123"), "role": "dispatcher", "full_name": "Dispatcher One", "phone": "1234567890", "created_at": datetime.utcnow()},
            {"username": "driver1", "password": hash_password("pass123"), "role": "driver", "full_name": "Driver One", "phone": "1234567891", "created_at": datetime.utcnow()},
            {"username": "hospital1", "password": hash_password("pass123"), "role": "hospital", "full_name": "Hospital Admin", "phone": "1234567892", "created_at": datetime.utcnow()},
            {"username": "user1", "password": hash_password("pass123"), "role": "user", "full_name": "Test User", "phone": "1234567893", "created_at": datetime.utcnow()}
        ]
        await users_col.insert_many(default_users)
        print("✅ Default users created")

# ---------------- Dispatch helpers ----------------
def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi, dlambda = np.radians(lat2-lat1), np.radians(lon2-lon1)
    a = np.sin(dphi/2)**2 + np.cos(phi1)*np.cos(phi2)*np.sin(dlambda/2)**2
    return 2*R*np.arcsin(np.sqrt(a))

async def train_eta_model():
    logs = await trip_logs_col.find({"actual_duration_s": {"$exists": True}}).to_list(None)
    if len(logs) < 5: return None
    X, y = [], []
    for log in logs:
        dist = haversine(log["caller_lat"], log["caller_lon"], log["hospital_lat"], log["hospital_lon"])
        severity = {"low": 1, "medium": 2, "high": 3}.get(log.get("severity","medium"),2)
        X.append([dist, severity])
        y.append(log["actual_duration_s"])
    return LinearRegression().fit(X, y)

async def get_osrm_eta(vehicle_lat, vehicle_lon, patient_lat, patient_lon, hospital_lat, hospital_lon):
    url = f"http://router.project-osrm.org/route/v1/driving/{vehicle_lon},{vehicle_lat};{patient_lon},{patient_lat};{hospital_lon},{hospital_lat}?overview=full&geometries=geojson&steps=true"
    try:
        async with httpx.AsyncClient() as client:
            res = await client.get(url, timeout=10)
            data = res.json()
            if data.get("routes") and len(data["routes"]) > 0:
                route = data["routes"][0]
                duration_sec = route.get("duration", 0)
                # Extract coordinates from geometry for polyline drawing
                coordinates = route.get("geometry", {}).get("coordinates", [])
                # Convert [lon, lat] to [lat, lon] for Leaflet
                route_coords = [[coord[1], coord[0]] for coord in coordinates]
                return duration_sec, route_coords
            else:
                return 0, []
    except Exception as e:
        print(f"OSRM Error: {e}")
        return 0, []

# ---------------- Dispatch API ----------------
@app.post("/dispatch/{incident_id}")
async def dispatch_vehicle(incident_id: str):
    incident = await incidents_col.find_one({"incident_id": incident_id})
    if not incident: return {"error": "Incident not found"}

    vehicles = await vehicles_col.find({"available": True}).to_list(None)
    if not vehicles: return {"error": "No vehicles available"}

    hospital = await hospitals_col.find_one()
    if not hospital: return {"error": "No hospital found"}

    hospital_lat, hospital_lon = hospital["lat"], hospital["lon"]
    min_eta, selected_vehicle, route_steps = float("inf"), None, []
    model = await train_eta_model()

    for v in vehicles:
        severity_weight = {"low":1,"medium":2,"high":3}.get(incident["severity"],2)
        try:
            eta_s = float(model.predict([[haversine(v["lat"],v["lon"],incident["lat"],incident["lon"]), severity_weight]]).item()) if model else None
        except:
            eta_s = None
        if eta_s is None:
            eta_s, route_coords = await get_osrm_eta(v["lat"],v["lon"],incident["lat"],incident["lon"],hospital_lat,hospital_lon)
        else:
            route_coords = []
        v["eta_s"] = eta_s
        if eta_s < min_eta:
            min_eta = eta_s
            selected_vehicle = v
            if route_coords and len(route_coords) > 0:
                route_steps = route_coords
            else:
                # Fallback: simple straight line route
                route_steps = [
                    [v["lat"], v["lon"]],
                    [incident["lat"], incident["lon"]],
                    [hospital_lat, hospital_lon]
                ]

    if not selected_vehicle: return {"error": "No suitable vehicle found"}

    await vehicles_col.update_one({"vehicle_id": selected_vehicle["vehicle_id"]}, {"$set": {"available": False}})
    await incidents_col.update_one({"incident_id": incident_id}, {"$set": {
        "vehicle_id": selected_vehicle["vehicle_id"],
        "status": "vehicle_assigned",
        "hospital": hospital["name"],
        "hospital_lat": hospital_lat,
        "hospital_lon": hospital_lon,
        "eta_s": min_eta,
        "route_steps": route_steps,
        "dispatch_time": datetime.utcnow()
    }})

    await trip_logs_col.insert_one({
        "incident_id": incident_id,
        "vehicle_id": selected_vehicle["vehicle_id"],
        "caller_lat": incident["lat"],
        "caller_lon": incident["lon"],
        "hospital_lat": hospital_lat,
        "hospital_lon": hospital_lon,
        "dispatch_time": datetime.utcnow(),
        "predicted_eta_s": min_eta,
        "severity": incident["severity"],
        "status": "assigned"
    })

    return {"vehicle_id": selected_vehicle["vehicle_id"], 
            "eta_s": min_eta,
            "eta_m": int(min_eta / 60),
            "hospital": hospital["name"], 
            "hospital_lat": hospital_lat,
            "hospital_lon": hospital_lon, 
            "route_steps": route_steps,
            "driver_name": selected_vehicle.get("driver_name", "Driver"),
            "vehicle_type": selected_vehicle.get("type", "BLS")}

# ---------------- WebSocket ----------------
@app.websocket("/ws")
async def ws_updates(ws: WebSocket):
    await ws.accept()
    try:
        while True:
            veh_raw = await vehicles_col.find().to_list(None)
            inc_raw = await incidents_col.find().to_list(None)

            veh_serialized = []
            for v in veh_raw:
                veh_serialized.append({
                    "vehicle_id": v.get("vehicle_id"),
                    "name": v.get("name"),
                    "lat": v.get("lat"),
                    "lon": v.get("lon"),
                    "available": v.get("available", True),
                    "status": "available" if v.get("available", True) else "assigned",
                    "eta_s": v.get("eta_s")
                })

            inc_serialized = []
            for i in inc_raw:
                doc = dict(i)
                if "vehicle_id" in i and i["vehicle_id"]:
                    veh = next((v for v in veh_raw if v["vehicle_id"] == i["vehicle_id"]), None)
                    if veh:
                        doc["vehicle_lat"] = veh["lat"]
                        doc["vehicle_lon"] = veh["lon"]
                inc_serialized.append(serialize_doc(doc))

            payload = {"vehicles": veh_serialized, "incidents": inc_serialized}
            try:
                await ws.send_text(json.dumps(payload))
            except Exception:
                # WebSocket connection closed or error occurred
                break
            await asyncio.sleep(2)
    except Exception:
        # Handle any WebSocket-related exceptions
        pass

# ---------------- Run Server ----------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")
