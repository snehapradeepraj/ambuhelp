# vehicle_simulator.py
import asyncio
import websockets
import json
import random

vehicles = [
    {"vehicle_id": "veh-1", "name": "Ambulance 1", "lat": 12.9716, "lon": 77.5946},
    {"vehicle_id": "veh-2", "name": "Ambulance 2", "lat": 12.9616, "lon": 77.5846},
    {"vehicle_id": "veh-3", "name": "Ambulance 3", "lat": 12.976,  "lon": 77.6},
]

async def simulate_locations():
    async with websockets.connect("ws://localhost:8000/ws") as ws:
        while True:
            # Randomly move vehicles slightly
            for v in vehicles:
                v["lat"] += random.uniform(-0.0005, 0.0005)
                v["lon"] += random.uniform(-0.0005, 0.0005)
            message = json.dumps({"vehicles": vehicles})
            await ws.send(message)
            await asyncio.sleep(2)  # update every 2 seconds

if __name__ == "__main__":
    asyncio.run(simulate_locations())
