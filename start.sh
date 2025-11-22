#!/bin/bash

# AmbuHelp MVP - Quick Start Script
# This script helps you quickly start the AmbuHelp application

echo "🚑 AmbuHelp MVP - Quick Start"
echo "=============================="
echo ""

# Check if server is already running
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  Server already running on port 8000"
    echo ""
    echo "📱 Access the applications:"
    echo "   Emergency Portal: http://localhost:8000/static/emergency.html"
    echo "   Hospital Dashboard: http://localhost:8000/static/hospital_new.html"
    echo "   Driver Dashboard: http://localhost:8000/static/driver.html"
    echo "   Dispatcher View: http://localhost:8000/static/index.html"
    echo "   Login Portal: http://localhost:8000/static/login.html"
    echo ""
    echo "📚 API Documentation: http://localhost:8000/docs"
    echo ""
    read -p "Press Enter to continue..."
    exit 0
fi

# Start the server
echo "🚀 Starting FastAPI server..."
echo ""
uvicorn main_merged:app --reload --host 0.0.0.0 --port 8000
