@echo off
echo 🚀 Starting AI Complaint Management System...

REM Check if MongoDB is running
echo 📊 Checking MongoDB connection...
netstat -an | findstr :27017 >nul
if %errorlevel% neq 0 (
    echo ❌ MongoDB is not running. Please start MongoDB first.
    echo    Run: net start MongoDB
    pause
    exit /b 1
)

echo ✅ MongoDB is running

REM Check if .env file exists
if not exist "server\.env" (
    echo ⚠️  .env file not found. Creating from template...
    copy "server\env.example" "server\.env"
    echo 📝 Please edit server\.env with your actual configuration values
    echo    - MONGODB_URI
    echo    - JWT_SECRET
    echo    - GEMINI_API_KEY
    echo    - EMAIL_USER and EMAIL_PASS
    echo    - TWILIO credentials (optional)
)

REM Install dependencies if needed
if not exist "node_modules" (
    echo 📦 Installing root dependencies...
    npm install
)

if not exist "server\node_modules" (
    echo 📦 Installing server dependencies...
    cd server
    npm install
    cd ..
)

if not exist "client\node_modules" (
    echo 📦 Installing client dependencies...
    cd client
    npm install
    cd ..
)

echo 🎉 All dependencies installed!

REM Start the application
echo 🚀 Starting the application...
npm run dev

pause






