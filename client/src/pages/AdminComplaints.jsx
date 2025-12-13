import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  User,
  Bot,
  MessageSquare,
  MoreVertical,
  X
} from 'lucide-react'

const AdminComplaints = () => {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    priority: '',
    assignedTo: '',
    page: 1,
    limit: 10
  })
  const [staff, setStaff] = useState([])
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [showAIResponse, setShowAIResponse] = useState(false)
  const [aiResponse, setAiResponse] = useState('')

  useEffect(() => {
    fetchComplaints()
    if (user?.role === 'management') {
      fetchStaff()
    }
  }, [filters, user])

  // Note: Backend now automatically filters complaints for teachers
  // No need to manually set assignedTo filter

  const fetchComplaints = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value)
      })

      const response = await axios.get(`/api/admin/complaints?${params}`)
      setComplaints(response.data.complaints)
    } catch (error) {
      console.error('Failed to fetch complaints:', error)
      toast.error('Failed to fetch complaints')
    } finally {
      setLoading(false)
    }
  }

  const fetchStaff = async () => {
    try {
      const response = await axios.get('/api/admin/staff')
      setStaff(response.data)
    } catch (error) {
      console.error('Failed to fetch staff:', error)
    }
  }

  const updateStatus = async (complaintId, status, resolution = '') => {
    try {
      await axios.put(`/api/admin/complaints/${complaintId}/status`, {
        status,
        resolution
      })
      toast.success(`Status updated to ${status}`)
      fetchComplaints()
    } catch (error) {
      console.error('Status update error:', error)
      toast.error('Failed to update status')
    }
  }

  const assignComplaint = async (complaintId, assignedTo) => {
    try {
      await axios.put(`/api/admin/complaints/${complaintId}/assign`, {
        assignedTo
      })
      toast.success('Complaint assigned successfully')
      fetchComplaints()
    } catch (error) {
      toast.error('Failed to assign complaint')
    }
  }

  const generateAIResponse = async (complaintId) => {
    try {
      const response = await axios.get(`/api/complaints/${complaintId}/ai-response`)
      setAiResponse(response.data.suggestedResponse)
      setShowAIResponse(true)
    } catch (error) {
      toast.error('Failed to generate AI response')
    }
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
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 rounded-lg p-6 text-white shadow-xl">
        <h1 className="text-2xl font-bold mb-2">Manage Complaints</h1>
        <p className="text-purple-100">
          {user?.role === 'teacher' 
            ? 'View and resolve complaints assigned to you'
            : 'Handle complaints efficiently with AI assistance'
          }
        </p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="input-field"
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="input-field"
            >
              <option value="">All Categories</option>
              <option value="Technical Issue">Technical Issue</option>
              <option value="Billing Error">Billing Error</option>
              <option value="Service Delay">Service Delay</option>
              <option value="Product Quality">Product Quality</option>
              <option value="Customer Service">Customer Service</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className="input-field"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {user?.role === 'management' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
              <select
                value={filters.assignedTo}
                onChange={(e) => setFilters({ ...filters, assignedTo: e.target.value })}
                className="input-field"
              >
                <option value="">All Staff</option>
                {staff.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-end">
            <button
              onClick={() => setFilters({ ...filters, page: 1 })}
              className="btn-primary w-full"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Complaints List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Complaint
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assigned To
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {complaints.map((complaint) => (
                <tr key={complaint._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{complaint.title}</div>
                      <div className="text-sm text-gray-500">{complaint.category}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{complaint.user?.name}</div>
                    <div className="text-sm text-gray-500">{complaint.user?.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`status-badge ${getStatusColor(complaint.status)}`}>
                      {complaint.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`status-badge ${getPriorityColor(complaint.priority)}`}>
                      {complaint.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {complaint.assignedTeachers && complaint.assignedTeachers.length > 0 ? (
                      <div className="text-sm">
                        {complaint.assignedTeachers.map((teacher, index) => (
                          <div key={teacher._id || index} className="text-gray-900">
                            {teacher.name} {teacher.department ? `(${teacher.department})` : ''}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-900">
                        {complaint.assignedTo?.name || 'Unassigned'}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      {/* Status Update Dropdown */}
                      <select
                        value={complaint.status}
                        onChange={(e) => updateStatus(complaint._id, e.target.value)}
                        className="text-xs border border-gray-300 rounded px-2 py-1 bg-white hover:border-blue-500 focus:border-blue-500 focus:outline-none"
                        title="Change status"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                      
                      <button
                        onClick={() => generateAIResponse(complaint._id)}
                        className="text-purple-600 hover:text-purple-900"
                        title="Generate AI Response"
                      >
                        <Bot className="h-4 w-4" />
                      </button>
                      <Link
                        to={`/complaints/${complaint._id}`}
                        className="text-purple-600 hover:text-purple-700 transition-colors"
                        title="View Details"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {complaints.length === 0 && (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No complaints found</p>
          </div>
        )}
      </div>

      {/* AI Response Modal */}
      {showAIResponse && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Bot className="h-5 w-5 text-purple-600 mr-2" />
                AI Suggested Response
              </h3>
              <button
                onClick={() => setShowAIResponse(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <p className="text-gray-800">{aiResponse}</p>
            </div>
            
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowAIResponse(false)}
                className="btn-secondary"
              >
                Close
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(aiResponse)
                  toast.success('Response copied to clipboard')
                }}
                className="btn-primary"
              >
                Copy Response
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminComplaints
