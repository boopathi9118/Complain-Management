import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'
import { 
  MessageSquare, 
  Plus, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Users,
  BarChart3,
  Lock
} from 'lucide-react'

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalComplaints: 0,
    pendingComplaints: 0,
    resolvedComplaints: 0,
    inProgressComplaints: 0
  })
  const [recentComplaints, setRecentComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    fetchDashboardData()
    if (user?.role === 'student') {
      fetchUnreadMessages()
      // Auto-refresh unread count every 10 seconds
      const interval = setInterval(() => {
        fetchUnreadMessages()
      }, 10000)
      return () => clearInterval(interval)
    }
  }, [user])

  const fetchDashboardData = async () => {
    try {
      let complaintsResponse, statsResponse, analyticsResponse;

      if (user?.role === 'student') {
        // Students see only their own complaints
        complaintsResponse = await axios.get('/api/complaints/my-complaints?limit=5');
        statsResponse = await axios.get('/api/admin/stats');
        analyticsResponse = { data: null };
      } else if (user?.role === 'teacher') {
        // Teachers see only complaints assigned to them
        complaintsResponse = await axios.get('/api/admin/complaints?limit=5');
        statsResponse = await axios.get('/api/admin/stats');
        analyticsResponse = { data: null };
      } else {
        // Management sees all complaints
        complaintsResponse = await axios.get('/api/admin/complaints?limit=5');
        analyticsResponse = await axios.get('/api/admin/analytics');
        statsResponse = analyticsResponse.data ? { data: analyticsResponse.data.overview } : await axios.get('/api/admin/stats');
      }

      setRecentComplaints(complaintsResponse.data.complaints || [])

      // Use stats from the stats endpoint (user-specific)
      if (statsResponse.data) {
        setStats({
          totalComplaints: statsResponse.data.totalComplaints || 0,
          pendingComplaints: statsResponse.data.pendingComplaints || 0,
          resolvedComplaints: statsResponse.data.resolvedComplaints || 0,
          inProgressComplaints: statsResponse.data.inProgressComplaints || 0
        })
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUnreadMessages = async () => {
    try {
      const response = await axios.get('/api/student-support/conversations')
      const conversations = response.data.conversations || []
      
      // Count total unread messages across all conversations
      let totalUnread = 0
      conversations.forEach(conv => {
        const unreadCount = conv.messages.filter(msg => {
          const senderId = msg.sender?._id?.toString() || msg.sender?.toString() || msg.sender
          const userId = user?._id?.toString() || user?.id?.toString()
          return senderId !== userId && !msg.isRead
        }).length
        totalUnread += unreadCount
      })
      
      setUnreadCount(totalUnread)
    } catch (error) {
      console.error('Failed to fetch unread messages:', error)
    }
  }

  const handlePrivateMessage = () => {
    navigate('/student-support')
  }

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 rounded-lg p-6 text-white shadow-xl">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-purple-100">
          {user?.role === 'management' 
            ? 'Manage college complaints and monitor system performance'
            : user?.role === 'teacher'
            ? 'Handle student complaints efficiently'
            : 'Track your college complaints and get updates'
          }
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {user?.role === 'student' && (
          <>
            <Link
              to="/create-complaint"
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
            >
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <Plus className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Create Complaint</h3>
                  <p className="text-sm text-gray-600">Submit a new complaint</p>
                </div>
              </div>
            </Link>

            <Link
              to="/complaints"
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
            >
              <div className="flex items-center">
                <div className="p-3 bg-teal-100 rounded-lg group-hover:bg-teal-200 transition-colors">
                  <MessageSquare className="h-6 w-6 text-teal-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">My Complaints</h3>
                  <p className="text-sm text-gray-600">View all complaints</p>
                </div>
              </div>
            </Link>

            <button
              onClick={handlePrivateMessage}
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group relative text-left w-full"
            >
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <Lock className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Private Messages</h3>
                  <p className="text-sm text-gray-600">Chat with your teachers</p>
                </div>
              </div>
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 h-6 w-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </>
        )}

        {user?.role === 'teacher' && (
          <>
            <Link
              to="/teacher"
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
            >
              <div className="flex items-center">
                <div className="p-3 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition-colors">
                  <BarChart3 className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Teacher Dashboard</h3>
                  <p className="text-sm text-gray-600">Manage student complaints</p>
                </div>
              </div>
            </Link>
          </>
        )}

        {user?.role === 'management' && (
          <>
            <Link
              to="/admin"
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
            >
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-lg group-hover:from-purple-200 group-hover:to-indigo-200 transition-colors">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Management Dashboard</h3>
                  <p className="text-sm text-gray-600">Oversee college operations</p>
                </div>
              </div>
            </Link>

            <Link
              to="/admin/analytics"
              className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer group"
            >
              <div className="flex items-center">
                <div className="p-3 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg group-hover:from-indigo-200 group-hover:to-purple-200 transition-colors">
                  <BarChart3 className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Analytics</h3>
                  <p className="text-sm text-gray-600">View college analytics</p>
                </div>
              </div>
            </Link>
          </>
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {user?.role === 'student' && (
          <>
            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <MessageSquare className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">My Complaints</p>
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
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <AlertCircle className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.inProgressComplaints}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Resolved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.resolvedComplaints}</p>
                </div>
              </div>
            </div>
          </>
        )}

        {(user?.role === 'teacher' || user?.role === 'management') && (
          <>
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
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <AlertCircle className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.inProgressComplaints}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Resolved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.resolvedComplaints}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recent Complaints */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Complaints</h2>
          <Link
            to="/complaints"
            className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
          >
            View all
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No complaints yet</p>
            <Link
              to="/create-complaint"
              className="btn-primary mt-4 inline-block"
            >
              Create your first complaint
            </Link>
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
                      {new Date(complaint.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className={`status-badge ${getStatusColor(complaint.status)}`}>
                    {complaint.status}
                  </span>
                  <Link
                    to={`/complaints/${complaint._id}`}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    View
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

export default Dashboard

