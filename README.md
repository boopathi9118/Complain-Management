<<<<<<< HEAD
# AI-Powered Online Complaint Management System

A comprehensive complaint management system powered by AI (Gemini API) with modern web technologies.

## 🚀 Features

### 🧠 AI & Automation Features
- **AI Complaint Categorization** - Automatically classifies complaints using Gemini API
- **Sentiment Analysis** - Detects emotional tone (angry, neutral, satisfied) for prioritization
- **AI Response Generator** - Suggests intelligent replies for staff
- **Complaint Priority Scoring** - AI-powered urgency ranking based on content analysis

### 💬 User Features
- **Chat-Based Complaint Submission** - Natural language complaint entry with AI extraction
- **Complaint Tracking Dashboard** - Real-time status updates and resolution tracking
- **Feedback & Rating System** - Post-resolution rating and feedback collection
- **Email/SMS Notifications** - Automatic updates on status changes

### 🧑‍💼 Admin & Staff Features
- **Admin Dashboard** - Central control panel for complaint management
- **AI Insights & Analytics** - Automated trend analysis and reporting
- **Auto-Generated Reports** - Weekly/monthly summaries with AI-generated insights
- **Team Collaboration Panel** - Multi-staff complaint handling and communication

## 🛠️ Tech Stack

### Frontend
- **Vite** - Fast build tool and dev server
- **React 18** - Modern React with hooks
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **React Hook Form** - Form handling
- **React Hot Toast** - Notifications
- **Lucide React** - Icon library
- **Recharts** - Data visualization

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **Nodemailer** - Email service
- **Twilio** - SMS service
- **Google Generative AI** - Gemini API integration

## 📦 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud)
- Gemini API key
- Email service credentials (Gmail)
- Twilio account (for SMS)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ai-complaint-management-system
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install all dependencies (root, server, client)
npm run install-all
```

### 3. Environment Configuration

#### Server Environment
Create `server/.env` file:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/complaint-management

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Client URL
CLIENT_URL=http://localhost:5173

# Gemini AI API
GEMINI_API_KEY=your-gemini-api-key-here

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Twilio SMS Configuration
TWILIO_SID=your-twilio-account-sid
TWILIO_TOKEN=your-twilio-auth-token
TWILIO_PHONE=your-twilio-phone-number
```

### 4. Start the Application

#### Development Mode (Both Frontend & Backend)
```bash
npm run dev
```

#### Individual Services
```bash
# Backend only
npm run server

# Frontend only
npm run client
```

### 5. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Complaints
- `POST /api/complaints` - Create complaint (with AI analysis)
- `GET /api/complaints/my-complaints` - Get user's complaints
- `GET /api/complaints/:id` - Get complaint details
- `POST /api/complaints/:id/messages` - Add message
- `POST /api/complaints/:id/feedback` - Submit feedback

### Admin
- `GET /api/admin/complaints` - Get all complaints
- `PUT /api/admin/complaints/:id/status` - Update status
- `PUT /api/admin/complaints/:id/assign` - Assign to staff
- `GET /api/admin/analytics` - Get analytics data
- `GET /api/admin/ai-insights` - Get AI insights

### AI Services
- `POST /api/ai/analyze` - Analyze text (sentiment, category)
- `POST /api/ai/generate-response` - Generate AI response
- `POST /api/ai/insights` - Generate insights from complaints

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `POST /api/notifications/send-email` - Send email notification
- `POST /api/notifications/send-sms` - Send SMS notification

## 🎯 Usage Guide

### For Users
1. **Register/Login** - Create account or sign in
2. **Create Complaint** - Use the AI-powered form to submit issues
3. **Track Progress** - Monitor complaint status and communicate with staff
4. **Provide Feedback** - Rate resolution quality after completion

### For Staff
1. **Access Admin Panel** - View assigned complaints
2. **Use AI Suggestions** - Get AI-generated response recommendations
3. **Update Status** - Change complaint status and add resolution notes
4. **Collaborate** - Communicate with team members and customers

### For Admins
1. **Monitor System** - View analytics dashboard and AI insights
2. **Manage Staff** - Create staff accounts and assign complaints
3. **Generate Reports** - Export AI-generated insights and trends
4. **System Configuration** - Configure notification preferences

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS protection
- Helmet.js security headers
- Input validation and sanitization

## 📊 AI Integration

The system uses Google's Gemini API for:
- **Text Classification** - Automatic complaint categorization
- **Sentiment Analysis** - Emotional tone detection
- **Priority Scoring** - Urgency assessment
- **Response Generation** - Professional reply suggestions
- **Insight Generation** - Trend analysis and recommendations

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Environment Variables for Production
Ensure all environment variables are properly configured for production:
- Use strong JWT secrets
- Configure production MongoDB URI
- Set up proper email/SMS credentials
- Configure CORS for production domain

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation
- Review the environment configuration

---

**Built with ❤️ using modern web technologies and AI integration**






=======
# Complain-Management
>>>>>>> 3fee5c90ee2c8ac285f380681b77fae90a639070
