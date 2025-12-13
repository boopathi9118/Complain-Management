import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { 
  Users, 
  MessageSquare, 
  TrendingUp, 
  Clock,
  CheckCircle,
  AlertCircle,
  BarChart3,
  GraduationCap
} from 'lucide-react'

const TeacherDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    totalComplaints: 0,
    pendingComplaints: 0,
    resolvedComplaints: 0,
    inProgressComplaints: 0,
    assignedComplaints: 0
  })
  const [recentComplaints, setRecentComplaints] = useState([])
  const [loading, setLoading] = useState(true)


  const fetchDashboardData = async () => {
    try {
      // Get user ID - can be _id or id
      const userId = user?._id || user?.id
      if (!userId) {
        setLoading(false)
        return
      }

      // Fetch teacher-specific complaints and stats
      const [complaintsResponse, statsResponse] = await Promise.all([
        axios.get('/api/admin/complaints?limit=5'), // Backend automatically filters by teacher
        axios.get('/api/admin/stats') // Backend automatically returns teacher-specific stats
      ])

      const assignedComplaints = complaintsResponse.data.complaints || []
      setRecentComplaints(assignedComplaints)

      // Use stats from the stats endpoint (teacher-specific)
      if (statsResponse.data) {
        setStats({
          totalComplaints: statsResponse.data.totalComplaints || 0,
          pendingComplaints: statsResponse.data.pendingComplaints || 0,
          resolvedComplaints: statsResponse.data.resolvedComplaints || 0,
          inProgressComplaints: statsResponse.data.inProgressComplaints || 0,
          assignedComplaints: statsResponse.data.totalComplaints || 0
        })
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchDashboardData()
    }
  }, [user])

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'In Progress':
        return <AlertCircle className="h-4 w-4 text-indigo-500" />
      case 'Resolved':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return 'status-pending'
      case 'In Progress':
        return 'status-in-progress'
      case 'Resolved':
        return 'status-resolved'
      default:
        return 'status-closed'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Low':
        return 'priority-low'
      case 'Medium':
        return 'priority-medium'
      case 'High':
        return 'priority-high'
      case 'Critical':
        return 'priority-critical'
      default:
        return 'priority-medium'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 rounded-lg p-6 text-white shadow-xl">
        <h1 className="text-2xl font-bold mb-2">Teacher Dashboard</h1>
        <p className="text-indigo-100">
          Manage student complaints assigned to you and provide academic support
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/admin/complaints"
          className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
        >
          <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <MessageSquare className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Manage Complaints</h3>
              <p className="text-sm text-gray-600">View and respond to complaints</p>
            </div>
          </div>
        </Link>

        <Link
          to="/student-support"
          className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
              <GraduationCap className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Student Support</h3>
              <p className="text-sm text-gray-600">Private communication with students</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <MessageSquare className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Complaints</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalComplaints}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingComplaints}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-teal-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-teal-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Resolved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.resolvedComplaints}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Assigned to Me</p>
              <p className="text-2xl font-bold text-gray-900">{stats.assignedComplaints}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Complaints</h2>
          <Link
            to="/admin/complaints"
            className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
          >
            View all
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">No complaints assigned to you</p>
            <p className="text-sm text-gray-500 mt-2">Complaints assigned to you will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentComplaints.map((complaint) => (
              <div key={complaint._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(complaint.status)}
                  <div>
                    <h3 className="font-medium text-gray-900">{complaint.title}</h3>
                    <p className="text-sm text-gray-600">
                      {complaint.user?.name} • {new Date(complaint.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className={`status-badge ${getPriorityColor(complaint.priority)}`}>
                    {complaint.priority}
                  </span>
                  <span className={`status-badge ${getStatusColor(complaint.status)}`}>
                    {complaint.status}
                  </span>
                    <Link
                    to={`/complaints/${complaint._id}`}
                    className="text-purple-600 hover:text-purple-700 text-sm font-medium transition-colors"
                  >
                    Respond
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default TeacherDashboard

