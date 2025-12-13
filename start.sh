#!/bin/bash

echo "🚀 Starting AI Complaint Management System..."

# Check if MongoDB is running
echo "📊 Checking MongoDB connection..."
if ! nc -z localhost 27017 2>/dev/null; then
    echo "❌ MongoDB is not running. Please start MongoDB first."
    echo "   On Windows: net start MongoDB"
    echo "   On macOS: brew services start mongodb-community"
    echo "   On Linux: sudo systemctl start mongod"
    exit 1
fi

echo "✅ MongoDB is running"

# Check if .env file exists
if [ ! -f "server/.env" ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp server/env.example server/.env
    echo "📝 Please edit server/.env with your actual configuration values"
    echo "   - MONGODB_URI"
    echo "   - JWT_SECRET"
    echo "   - GEMINI_API_KEY"
    echo "   - EMAIL_USER and EMAIL_PASS"
    echo "   - TWILIO credentials (optional)"
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing root dependencies..."
    npm install
fi

if [ ! -d "server/node_modules" ]; then
    echo "📦 Installing server dependencies..."
    cd server && npm install && cd ..
fi

if [ ! -d "client/node_modules" ]; then
    echo "📦 Installing client dependencies..."
    cd client && npm install && cd ..
fi

echo "🎉 All dependencies installed!"

# Start the application
echo "🚀 Starting the application..."
npm run dev






