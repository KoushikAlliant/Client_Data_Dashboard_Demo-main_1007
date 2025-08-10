#!/bin/bash

# Medicaid Analytics Agent Startup Script
echo "🏥 Starting Medicaid Cost Reporting and Analytics Agent..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed. Please install Python 3.11 or later."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed. Please install Node.js 18 or later."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install Python dependencies
echo "📦 Installing Python dependencies..."
cd backend
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "❌ Failed to install Python dependencies"
    exit 1
fi
cd ..

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Failed to install Node.js dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Function to start backend
start_backend() {
    echo "🚀 Starting backend API server..."
    cd backend
    python main.py &
    BACKEND_PID=$!
    cd ..
    echo "✅ Backend started with PID: $BACKEND_PID"
}

# Function to start frontend
start_frontend() {
    echo "🚀 Starting frontend development server..."
    npm start &
    FRONTEND_PID=$!
    echo "✅ Frontend started with PID: $FRONTEND_PID"
}

# Start services
start_backend
sleep 5  # Give backend time to start
start_frontend

echo ""
echo "🎉 Medicaid Analytics Agent is now running!"
echo ""
echo "📊 Dashboard:     http://localhost:3000"
echo "🔗 API:          http://localhost:8000"
echo "📖 API Docs:     http://localhost:8000/docs"
echo ""
echo "💡 Demo Scenarios:"
echo "   • Upload sample data from the sample_data/ folder"
echo "   • Try natural language queries like:"
echo "     - 'Show me FMAP trends for Q1 2025'"
echo "     - 'Which MCO had the highest cost per member?'"
echo "     - 'Forecast next quarter's expenditures'"
echo ""
echo "🛑 To stop the servers:"
echo "   • Press Ctrl+C to stop this script"
echo "   • Or run: kill $BACKEND_PID $FRONTEND_PID"
echo ""

# Store PIDs for cleanup
echo $BACKEND_PID > .backend.pid
echo $FRONTEND_PID > .frontend.pid

# Wait for user to stop
trap 'echo ""; echo "🛑 Stopping services..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; rm -f .backend.pid .frontend.pid; echo "✅ Services stopped"; exit 0' INT

echo "⏳ Services are running. Press Ctrl+C to stop..."
wait 