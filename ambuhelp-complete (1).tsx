import React, { useState, useEffect, useRef } from 'react';
import { Activity, Phone, MapPin, AlertCircle, Clock, Navigation, CheckCircle, X, User, Calendar, Bell, TrendingUp, Bed, Users, Heart, Droplet, Wind, ZoomIn, ZoomOut, Building2, Brain, Stethoscope } from 'lucide-react';

class AmbuHelpWebSocket {
  constructor() {
    this.listeners = new Set();
    this.connected = false;
  }

  connect() {
    this.connected = true;
    setTimeout(() => {
      this.broadcast({ type: 'connection', status: 'connected' });
    }, 100);
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  broadcast(data) {
    this.listeners.forEach(callback => callback(data));
  }

  send(data) {
    setTimeout(() => {
      this.handleServerResponse(data);
    }, 1000);
  }

  handleServerResponse(clientData) {
    if (clientData.type === 'emergency_request') {
      this.broadcast({
        type: 'ai_allocation_started',
        incidentId: clientData.incidentId,
        message: 'AI analyzing fleet and traffic...'
      });

      setTimeout(() => {
        const ambulanceId = 'AMB-' + Math.floor(Math.random() * 1000);
        const baseEta = Math.floor(Math.random() * 6) + 6;
        const optimizedEta = Math.max(7, baseEta - 3);
        
        const ambulanceLocation = {
          lat: clientData.location.lat + (Math.random() - 0.5) * 0.02,
          lng: clientData.location.lng + (Math.random() - 0.5) * 0.02
        };

        const hospital = clientData.selectedHospital || this.selectBestHospital(clientData.emergencyType);

        this.broadcast({
          type: 'ambulance_dispatched',
          incidentId: clientData.incidentId,
          ambulanceId,
          eta: optimizedEta,
          patient: clientData.patient,
          location: clientData.location,
          ambulanceLocation,
          emergencyType: clientData.emergencyType,
          hospitalChoice: clientData.hospitalChoice,
          selectedHospital: hospital,
          vehicleType: clientData.severity === 'critical' ? 'ALS (Advanced Life Support)' : 'BLS (Basic Life Support)',
          driver: {
            name: 'Ravi Kumar',
            contact: '+91 98765 43210',
            experience: '8 years',
            rating: 4.8
          },
          vehicleNo: 'KA-01-AB-' + Math.floor(Math.random() * 9000 + 1000)
        });

        this.simulateAmbulanceMovement(clientData.incidentId, ambulanceLocation, clientData.location, optimizedEta);
      }, 2000);
    }

    if (clientData.type === 'vitals_submitted') {
      this.broadcast({
        type: 'vitals_received',
        incidentId: clientData.incidentId,
        message: 'Vitals sent to hospital'
      });

      setTimeout(() => {
        this.broadcast({
          type: 'hospital_prepared',
          incidentId: clientData.incidentId,
          message: 'Emergency room prepared',
          estimatedHospitalEta: 12
        });
      }, 1500);
    }
  }

  selectBestHospital(emergencyType) {
    const HOSPITALS = [
      { id: 'H1', name: 'Apollo Hospital', specialties: ['Cardiac', 'Trauma'], distance: 3.2, eta: 8, beds: 5, address: 'Greams Road, Chennai' },
      { id: 'H2', name: 'Manipal Hospital', specialties: ['Neuro', 'Orthopedic'], distance: 2.8, eta: 7, beds: 3, address: 'HAL Airport Road, Bangalore' },
      { id: 'H3', name: 'Fortis Hospital', specialties: ['Cardiac', 'Emergency'], distance: 4.1, eta: 10, beds: 8, address: 'Bannerghatta Road, Bangalore' },
      { id: 'H4', name: 'Columbia Asia', specialties: ['General', 'Pediatric'], distance: 1.9, eta: 5, beds: 2, address: 'Kirloskar Business Park, Bangalore' },
      { id: 'H5', name: 'BGS Global Hospital', specialties: ['Multi-specialty'], distance: 5.2, eta: 13, beds: 6, address: 'Kengeri, Bangalore' }
    ];

    const specialtyMap = {
      'cardiac': ['Cardiac', 'Emergency'],
      'accident': ['Trauma', 'Emergency'],
      'respiratory': ['Emergency', 'General'],
      'stroke': ['Neuro', 'Emergency'],
      'trauma': ['Trauma', 'Orthopedic'],
      'other': ['General', 'Emergency']
    };

    const requiredSpecialties = specialtyMap[emergencyType] || ['General'];
    
    const scored = HOSPITALS.map(h => ({
      ...h,
      score: h.specialties.some(s => requiredSpecialties.includes(s)) ? 10 : 0
    })).sort((a, b) => (b.score - a.score) || (a.distance - b.distance));

    return scored[0];
  }

  simulateAmbulanceMovement(incidentId, startPos, endPos, totalMinutes) {
    let step = 0;
    const totalSteps = totalMinutes * 6;
    let signalsPassed = 0;
    
    const interval = setInterval(() => {
      step++;
      const progress = step / totalSteps;
      
      if (progress >= 1) {
        clearInterval(interval);
        this.broadcast({
          type: 'ambulance_arrived',
          incidentId,
          needsVitals: true
        });
        return;
      }

      const currentLat = startPos.lat + (endPos.lat - startPos.lat) * progress;
      const currentLng = startPos.lng + (endPos.lng - startPos.lng) * progress;
      const remainingEta = Math.ceil(totalMinutes * (1 - progress));

      if (Math.random() > 0.7 && signalsPassed < 3) {
        signalsPassed++;
        this.broadcast({
          type: 'signal_preemption',
          incidentId,
          message: `Traffic signal ${signalsPassed} cleared via MQTT`,
          timeSaved: Math.floor(Math.random() * 30) + 20
        });
      }

      this.broadcast({
        type: 'ambulance_position_update',
        incidentId,
        position: { lat: currentLat, lng: currentLng },
        eta: remainingEta,
        progress: Math.floor(progress * 100),
        signalsCleared: signalsPassed
      });
    }, 3000);
  }

  disconnect() {
    this.connected = false;
    this.listeners.clear();
  }
}

const wsService = new AmbuHelpWebSocket();

const HOSPITALS = [
  { id: 'H1', name: 'Apollo Hospital', specialties: ['Cardiac', 'Trauma'], distance: 3.2, eta: 8, beds: 5, address: 'Greams Road, Chennai' },
  { id: 'H2', name: 'Manipal Hospital', specialties: ['Neuro', 'Orthopedic'], distance: 2.8, eta: 7, beds: 3, address: 'HAL Airport Road, Bangalore' },
  { id: 'H3', name: 'Fortis Hospital', specialties: ['Cardiac', 'Emergency'], distance: 4.1, eta: 10, beds: 8, address: 'Bannerghatta Road, Bangalore' },
  { id: 'H4', name: 'Columbia Asia', specialties: ['General', 'Pediatric'], distance: 1.9, eta: 5, beds: 2, address: 'Kirloskar Business Park, Bangalore' },
  { id: 'H5', name: 'BGS Global Hospital', specialties: ['Multi-specialty'], distance: 5.2, eta: 13, beds: 6, address: 'Kengeri, Bangalore' }
];

function LiveMap({ userLocation, ambulanceLocation, showRoute, zoom = 14, height = '400px' }) {
  const canvasRef = useRef(null);
  const [currentZoom, setCurrentZoom] = useState(zoom);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, width, height);

    const centerLat = (userLocation.lat + (ambulanceLocation?.lat || userLocation.lat)) / 2;
    const centerLng = (userLocation.lng + (ambulanceLocation?.lng || userLocation.lng)) / 2;
    const scale = Math.pow(2, currentZoom) * 3000;

    const toCanvasCoords = (lat, lng) => {
      const x = (lng - centerLng) * scale + width / 2;
      const y = (centerLat - lat) * scale + height / 2;
      return { x, y };
    };

    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    for (let i = 0; i < height; i += 40) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }

    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 3;
    for (let i = 0; i < 15; i++) {
      const startX = Math.random() * width;
      const startY = Math.random() * height;
      const endX = startX + (Math.random() - 0.5) * 200;
      const endY = startY + (Math.random() - 0.5) * 200;
      
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    if (showRoute && ambulanceLocation) {
      const userPos = toCanvasCoords(userLocation.lat, userLocation.lng);
      const ambPos = toCanvasCoords(ambulanceLocation.lat, ambulanceLocation.lng);
      
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(ambPos.x, ambPos.y);
      ctx.lineTo(userPos.x, userPos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const userPos = toCanvasCoords(userLocation.lat, userLocation.lng);
    
    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
    ctx.beginPath();
    ctx.arc(userPos.x, userPos.y, 40, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'rgba(59, 130, 246, 0.4)';
    ctx.beginPath();
    ctx.arc(userPos.x, userPos.y, 25, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(userPos.x, userPos.y, 12, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Patient', userPos.x, userPos.y + 30);

    if (ambulanceLocation) {
      const ambPos = toCanvasCoords(ambulanceLocation.lat, ambulanceLocation.lng);
      
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(ambPos.x, ambPos.y, 16, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ambPos.x - 8, ambPos.y);
      ctx.lineTo(ambPos.x + 8, ambPos.y);
      ctx.moveTo(ambPos.x, ambPos.y - 8);
      ctx.lineTo(ambPos.x, ambPos.y + 8);
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Ambulance', ambPos.x, ambPos.y + 35);
    }

  }, [userLocation, ambulanceLocation, showRoute, currentZoom]);

  return (
    <div className="relative" style={{ height }}>
      <canvas
        ref={canvasRef}
        width={800}
        height={parseInt(height)}
        className="w-full h-full rounded-lg"
      />
      
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <button
          onClick={() => setCurrentZoom(z => Math.min(z + 1, 18))}
          className="bg-gray-800/90 hover:bg-gray-700 text-white p-2 rounded-lg shadow-lg transition"
        >
          <ZoomIn size={20} />
        </button>
        <button
          onClick={() => setCurrentZoom(z => Math.max(z - 1, 10))}
          className="bg-gray-800/90 hover:bg-gray-700 text-white p-2 rounded-lg shadow-lg transition"
        >
          <ZoomOut size={20} />
        </button>
      </div>
    </div>
  );
}

export default function AmbuHelpApp() {
  const [step, setStep] = useState('home');
  const [location, setLocation] = useState(null);
  const [hospitalChoice, setHospitalChoice] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [emergencyType, setEmergencyType] = useState('');
  const [patientDetails, setPatientDetails] = useState({ name: '', age: '', gender: '', symptoms: '' });
  const [ambulanceData, setAmbulanceData] = useState(null);
  const [ambulanceLocation, setAmbulanceLocation] = useState(null);
  const [eta, setEta] = useState(null);
  const [progress, setProgress] = useState(0);
  const [incidentId, setIncidentId] = useState(null);
  const [signalsCleared, setSignalsCleared] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [arrived, setArrived] = useState(false);
  const [vitalsSubmitted, setVitalsSubmitted] = useState(false);
  const [vitalSigns, setVitalSigns] = useState({
    heartRate: '',
    bloodPressure: '',
    spo2: '',
    temperature: '',
    consciousness: 'alert'
  });

  useEffect(() => {
    wsService.connect();
    
    const unsubscribe = wsService.subscribe((data) => {
      if (data.type === 'ambulance_dispatched' && data.incidentId === incidentId) {
        setAmbulanceData({
          id: data.ambulanceId,
          type: data.vehicleType,
          driver: data.driver,
          vehicleNo: data.vehicleNo
        });
        setSelectedHospital(data.selectedHospital);
        setAmbulanceLocation(data.ambulanceLocation);
        setEta(data.eta);
        setStep('tracking');
      }
      
      if (data.type === 'signal_preemption' && data.incidentId === incidentId) {
        setSignalsCleared(prev => prev + 1);
        setNotifications(prev => [...prev, { type: 'success', message: data.message, id: Date.now() }]);
      }

      if (data.type === 'ambulance_position_update' && data.incidentId === incidentId) {
        setAmbulanceLocation(data.position);
        setEta(data.eta);
        setProgress(data.progress);
      }

      if (data.type === 'ambulance_arrived' && data.incidentId === incidentId) {
        setEta(0);
        setProgress(100);
        setArrived(true);
        setNotifications(prev => [...prev, { type: 'success', message: 'Ambulance has arrived!', id: Date.now() }]);
      }

      if (data.type === 'vitals_received' && data.incidentId === incidentId) {
        setNotifications(prev => [...prev, { type: 'success', message: 'Vitals sent to hospital', id: Date.now() }]);
      }

      if (data.type === 'hospital_prepared' && data.incidentId === incidentId) {
        setNotifications(prev => [...prev, { type: 'success', message: 'Emergency room prepared', id: Date.now() }]);
      }
    });

    return () => {
      unsubscribe();
      wsService.disconnect();
    };
  }, [incidentId]);

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
          setStep('hospital-choice');
        },
        () => {
          setLocation({ lat: 12.9716, lng: 77.5946 });
          setStep('hospital-choice');
        }
      );
    } else {
      setLocation({ lat: 12.9716, lng: 77.5946 });
      setStep('hospital-choice');
    }
  };

  const dispatchAmbulance = () => {
    if (!patientDetails.name || !patientDetails.age || !patientDetails.gender || !patientDetails.symptoms) {
      alert('Please fill in all fields');
      return;
    }

    const newIncidentId = 'INC-' + Date.now();
    setIncidentId(newIncidentId);
    setStep('dispatched');

    wsService.send({
      type: 'emergency_request',
      incidentId: newIncidentId,
      location,
      emergencyType,
      severity: emergencyType === 'cardiac' ? 'critical' : emergencyType === 'accident' ? 'high' : 'medium',
      patient: patientDetails,
      hospitalChoice,
      selectedHospital,
      timestamp: new Date()
    });
  };

  const submitVitals = () => {
    if (!vitalSigns.heartRate || !vitalSigns.bloodPressure || !vitalSigns.spo2) {
      alert('Please fill in heart rate, blood pressure, and SpO2');
      return;
    }

    wsService.send({
      type: 'vitals_submitted',
      incidentId,
      vitalSigns,
      patientDetails,
      timestamp: new Date()
    });

    setVitalsSubmitted(true);
  };

  const emergencyTypes = [
    { id: 'cardiac', label: 'Cardiac Emergency', icon: '❤️', color: 'bg-red-500' },
    { id: 'accident', label: 'Road Accident', icon: '🚗', color: 'bg-orange-500' },
    { id: 'respiratory', label: 'Breathing Problem', icon: '🫁', color: 'bg-blue-500' },
    { id: 'stroke', label: 'Stroke/Seizure', icon: '🧠', color: 'bg-purple-500' },
    { id: 'trauma', label: 'Major Injury', icon: '🩹', color: 'bg-yellow-500' },
    { id: 'other', label: 'Other Emergency', icon: '🚨', color: 'bg-gray-500' }
  ];

  if (step === 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 via-red-500 to-orange-500 flex flex-col items-center justify-center p-6">
        <div className="text-center mb-12">
          <Activity className="w-24 h-24 text-white mx-auto mb-4" strokeWidth={2} />
          <h1 className="text-5xl font-bold text-white mb-4">AmbuHelp</h1>
          <p className="text-xl text-white/90 mb-2">Emergency Ambulance Service</p>
          <p className="text-white/80">AI-Powered - Live GPS Tracking - Hospital Integration</p>
        </div>
        <button onClick={getLocation} className="bg-white text-red-600 px-12 py-6 rounded-full text-2xl font-bold shadow-2xl hover:scale-105 transition-transform flex items-center gap-4">
          <Phone size={32} />
          Call Ambulance
        </button>
        <div className="mt-12 text-center text-white/80 text-sm">
          <p>Average response time: <span className="font-bold text-white">9 minutes</span></p>
          <p className="mt-2">Response time reduced from 25 min to 9 min with AI</p>
        </div>
      </div>
    );
  }

  if (step === 'hospital-choice') {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold mb-2">Hospital Selection</h2>
          <p className="text-gray-400 mb-6">Choose how you want to select the hospital</p>
          
          {location && (
            <div className="bg-green-500/20 border border-green-500 rounded-lg p-4 mb-6 flex items-start gap-3">
              <MapPin className="text-green-500 flex-shrink-0" size={20} />
              <div className="text-sm">
                <p className="font-semibold text-green-400">Location Detected</p>
                <p className="text-gray-300">Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4">
            <button 
              onClick={() => { setHospitalChoice('manual'); setStep('select-hospital'); }}
              className="bg-blue-600 hover:bg-blue-700 rounded-xl p-6 text-left transition-all hover:scale-105 shadow-lg"
            >
              <div className="flex items-center gap-4 mb-3">
                <Building2 size={40} className="text-blue-200" />
                <div>
                  <h3 className="text-xl font-bold">Select Your Hospital</h3>
                  <p className="text-sm text-blue-200">Choose a specific hospital manually</p>
                </div>
              </div>
              <p className="text-sm text-blue-100">You know which hospital you prefer or your doctor is there</p>
            </button>

            <button 
              onClick={() => { setHospitalChoice('ai'); setStep('emergency-type'); }}
              className="bg-purple-600 hover:bg-purple-700 rounded-xl p-6 text-left transition-all hover:scale-105 shadow-lg"
            >
              <div className="flex items-center gap-4 mb-3">
                <Brain size={40} className="text-purple-200" />
                <div>
                  <h3 className="text-xl font-bold">Let AI Choose Best Hospital</h3>
                  <p className="text-sm text-purple-200">AI selects based on emergency type and distance</p>
                </div>
              </div>
              <p className="text-sm text-purple-100">Recommended: Fastest route, best specialty match, bed availability</p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'select-hospital') {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold mb-2">Select Hospital</h2>
          <p className="text-gray-400 mb-6">Choose your preferred hospital</p>
          
          <div className="space-y-3">
            {HOSPITALS.map(hospital => (
              <button
                key={hospital.id}
                onClick={() => { setSelectedHospital(hospital); setStep('emergency-type'); }}
                className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl p-4 text-left transition"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-bold text-lg">{hospital.name}</h3>
                    <p className="text-sm text-gray-400">{hospital.specialties.join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-400">Distance</p>
                    <p className="font-bold">{hospital.distance} km</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-400">ETA: <span className="text-white font-semibold">{hospital.eta} min</span></span>
                  <span className="text-gray-400">Beds: <span className="text-green-400 font-semibold">{hospital.beds} available</span></span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'emergency-type') {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Select Emergency Type</h2>
          <div className="grid grid-cols-2 gap-4">
            {emergencyTypes.map(type => (
              <button key={type.id} onClick={() => { setEmergencyType(type.id); setStep('details'); }}
                className={`${type.color} hover:opacity-90 rounded-xl p-6 text-center transition-transform hover:scale-105 shadow-lg`}>
                <div className="text-5xl mb-3">{type.icon}</div>
                <div className="font-semibold">{type.label}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'details') {
    const selectedType = emergencyTypes.find(t => t.id === emergencyType);
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Patient Details</h2>
          <div className={`${selectedType.color} rounded-xl p-4 mb-6 flex items-center gap-3`}>
            <span className="text-3xl">{selectedType.icon}</span>
            <div>
              <p className="font-semibold">{selectedType.label}</p>
              <p className="text-sm opacity-90">Ambulance will be dispatched immediately</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Patient Name</label>
              <input type="text" value={patientDetails.name} onChange={(e) => setPatientDetails({...patientDetails, name: e.target.value})}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white" placeholder="Full name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Age</label>
                <input type="number" value={patientDetails.age} onChange={(e) => setPatientDetails({...patientDetails, age: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white" placeholder="Age" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Gender</label>
                <select value={patientDetails.gender} onChange={(e) => setPatientDetails({...patientDetails, gender: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white">
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Brief Symptoms</label>
              <textarea value={patientDetails.symptoms} onChange={(e) => setPatientDetails({...patientDetails, symptoms: e.target.value})}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white h-24 resize-none" placeholder="Describe the emergency..." />
            </div>
            <button onClick={dispatchAmbulance}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-lg transition flex items-center justify-center gap-3 text-lg">
              <Phone size={24} />
              Dispatch Ambulance Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'dispatched') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-6">
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-full bg-blue-500/20 animate-ping absolute"></div>
          <div className="w-32 h-32 rounded-full bg-blue-500 flex items-center justify-center relative">
            <Activity className="animate-pulse" size={64} />
          </div>
        </div>
        <h2 className="text-3xl font-bold mb-4">AI Allocation Engine Active</h2>
        <p className="text-gray-400 mb-8">Finding nearest ambulance with optimal route...</p>
        <div className="space-y-3 text-left bg-gray-800 rounded-lg p-6 max-w-md w-full">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={20} />
            <span>GPS location locked</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={20} />
            <span>Analyzing live traffic (OSRM)</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span>Selecting optimal ambulance</span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'tracking') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col">
        <div className="bg-gradient-to-r from-green-600 to-green-500 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold">Ambulance En Route</h2>
              <p className="text-sm opacity-90">AI-Optimized Route - Live GPS</p>
            </div>
            <div className="bg-white/20 rounded-lg px-4 py-2">
              <p className="text-sm opacity-90">Progress</p>
              <p className="text-2xl font-bold">{progress}%</p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-sm opacity-90">Estimated Arrival</p>
                <p className="text-5xl font-bold">{eta}</p>
                <p className="text-lg opacity-90">minutes</p>
              </div>
              <Clock size={56} />
            </div>
            <div className="w-full bg-white/20 rounded-full h-3 mt-4">
              <div className="bg-white rounded-full h-3 transition-all duration-500" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-6">
            <LiveMap
              userLocation={location}
              ambulanceLocation={ambulanceLocation}
              showRoute={true}
              height="350px"
            />

            {ambulanceData && (
              <div className="bg-gray-800 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Activity size={24} className="text-green-500" />
                  Ambulance Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Ambulance ID</p>
                    <p className="font-bold text-lg">{ambulanceData.id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Vehicle Number</p>
                    <p className="font-bold text-lg">{ambulanceData.vehicleNo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Type</p>
                    <p className="font-bold">{ambulanceData.type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Driver</p>
                    <p className="font-bold">{ambulanceData.driver.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Contact</p>
                    <p className="font-bold text-blue-400">{ambulanceData.driver.contact}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Experience</p>
                    <p className="font-bold">{ambulanceData.driver.experience}</p>
                  </div>
                </div>
              </div>
            )}

            {selectedHospital && (
              <div className="bg-gray-800 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Building2 size={24} className="text-blue-500" />
                  Destination Hospital
                </h3>
                <div className="space-y-2">
                  <p className="font-bold text-lg">{selectedHospital.name}</p>
                  <p className="text-sm text-gray-400">{selectedHospital.address}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-sm">
                      <span className="text-gray-400">Specialties:</span> {selectedHospital.specialties.join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm">
                      <span className="text-gray-400">Available Beds:</span> <span className="text-green-400 font-bold">{selectedHospital.beds}</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {signalsCleared > 0 && (
              <div className="bg-blue-500/20 border border-blue-500 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <Navigation className="text-blue-400" size={24} />
                  <div>
                    <p className="font-bold">Traffic Signal Preemption Active</p>
                    <p className="text-sm text-gray-300">{signalsCleared} signals cleared via MQTT</p>
                  </div>
                </div>
              </div>
            )}

            {notifications.length > 0 && (
              <div className="space-y-2">
                {notifications.slice(-3).map(notif => (
                  <div key={notif.id} className="bg-green-500/20 border border-green-500 rounded-lg p-3 flex items-center gap-3">
                    <CheckCircle className="text-green-400" size={20} />
                    <span className="text-sm">{notif.message}</span>
                  </div>
                ))}
              </div>
            )}

            {arrived && !vitalsSubmitted && (
              <div className="bg-gray-800 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Stethoscope size={24} className="text-red-500" />
                  Record Vital Signs
                </h3>
                <p className="text-sm text-gray-400 mb-4">Driver will collect and enter patient vitals</p>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-2 flex items-center gap-2">
                        <Heart size={16} />
                        Heart Rate (bpm)
                      </label>
                      <input
                        type="number"
                        value={vitalSigns.heartRate}
                        onChange={(e) => setVitalSigns({...vitalSigns, heartRate: e.target.value})}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                        placeholder="e.g., 80"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 flex items-center gap-2">
                        <Droplet size={16} />
                        Blood Pressure
                      </label>
                      <input
                        type="text"
                        value={vitalSigns.bloodPressure}
                        onChange={(e) => setVitalSigns({...vitalSigns, bloodPressure: e.target.value})}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                        placeholder="e.g., 120/80"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 flex items-center gap-2">
                        <Wind size={16} />
                        SpO2 (%)
                      </label>
                      <input
                        type="number"
                        value={vitalSigns.spo2}
                        onChange={(e) => setVitalSigns({...vitalSigns, spo2: e.target.value})}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                        placeholder="e.g., 98"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2">Temperature (°F)</label>
                      <input
                        type="number"
                        value={vitalSigns.temperature}
                        onChange={(e) => setVitalSigns({...vitalSigns, temperature: e.target.value})}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                        placeholder="e.g., 98.6"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2">Consciousness Level</label>
                    <select
                      value={vitalSigns.consciousness}
                      onChange={(e) => setVitalSigns({...vitalSigns, consciousness: e.target.value})}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                    >
                      <option value="alert">Alert</option>
                      <option value="drowsy">Drowsy</option>
                      <option value="unconscious">Unconscious</option>
                    </select>
                  </div>
                  <button
                    onClick={submitVitals}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition"
                  >
                    Submit Vitals to Hospital
                  </button>
                </div>
              </div>
            )}

            {vitalsSubmitted && (
              <div className="bg-green-500/20 border border-green-500 rounded-xl p-6 text-center">
                <CheckCircle className="text-green-400 mx-auto mb-3" size={48} />
                <h3 className="text-2xl font-bold mb-2">Patient Data Transmitted</h3>
                <p className="text-gray-300">Hospital emergency room is prepared and waiting</p>
                <div className="mt-4 text-sm text-gray-400">
                  <p>Estimated arrival at hospital: 12 minutes</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}