import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { NotificationProvider } from './contexts/NotificationContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Complaints from './pages/Complaints'
import ComplaintDetail from './pages/ComplaintDetail'
import CreateComplaint from './pages/CreateComplaint'
import AdminDashboard from './pages/AdminDashboard'
import TeacherDashboard from './pages/TeacherDashboard'
import AdminComplaints from './pages/AdminComplaints'
import Analytics from './pages/Analytics'
import Profile from './pages/Profile'
import StudentSupport from './pages/StudentSupport'

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="create-complaint" element={<CreateComplaint />} />
            <Route path="admin" element={
              <ProtectedRoute role="management">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="teacher" element={
              <ProtectedRoute role="teacher">
                <TeacherDashboard />
              </ProtectedRoute>
            } />
            <Route path="admin/complaints" element={
              <ProtectedRoute role={['management', 'teacher']}>
                <AdminComplaints />
              </ProtectedRoute>
            } />
            <Route path="admin/analytics" element={
              <ProtectedRoute role="management">
                <Analytics />
              </ProtectedRoute>
            } />
            <Route path="student-support" element={
              <ProtectedRoute roles={['teacher', 'student']}>
                <StudentSupport />
              </ProtectedRoute>
            } />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  )
}

export default App

