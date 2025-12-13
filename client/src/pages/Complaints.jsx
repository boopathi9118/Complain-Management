import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { 
  Clock, 
  CheckCircle, 
  AlertCircle,
  MessageSquare,
  Plus,
  Search,
  Filter
} from 'lucide-react'

const Complaints = () => {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    page: 1,
    limit: 10
  })
  const [pagination, setPagination] = useState({
    totalPages: 0,
    currentPage: 1,
    total: 0
  })

  useEffect(() => {
    fetchComplaints()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.category, filters.page, filters.limit])

  const fetchComplaints = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      // Add filters to params only if they have values
      if (filters.status) params.append('status', filters.status)
      if (filters.category) params.append('category', filters.category)
      if (filters.page) params.append('page', filters.page)
      if (filters.limit) params.append('limit', filters.limit)

      console.log('Fetching complaints with filters:', params.toString())
      const response = await axios.get(`/api/complaints/my-complaints?${params}`)
      console.log('Complaints response:', response.data)
      
      setComplaints(response.data.complaints || [])
      setPagination({
        totalPages: response.data.totalPages || 1,
        currentPage: response.data.currentPage || 1,
        total: response.data.total || 0
      })
    } catch (error) {
      console.error('Failed to fetch complaints:', error)
      toast.error('Failed to fetch complaints')
    } finally {
      setLoading(false)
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
      <div className="bg-gradient-to-r from-green-600 to-green-800 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">My Complaints</h1>
            <p className="text-green-100">
              Track and manage your submitted complaints
            </p>
          </div>
          <Link
            to="/create-complaint"
            className="bg-white text-green-600 px-4 py-2 rounded-lg font-medium hover:bg-gray-100 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>New Complaint</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="input-field"
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
              className="input-field"
            >
              <option value="">All Categories</option>
              <option value="Academic Issues">Academic Issues</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Faculty Concerns">Faculty Concerns</option>
              <option value="Administrative">Administrative</option>
              <option value="Hostel/Facilities">Hostel/Facilities</option>
              <option value="Examination">Examination</option>
              <option value="Library Services">Library Services</option>
              <option value="Cafeteria">Cafeteria</option>
              <option value="Transport">Transport</option>
              <option value="Other">Other</option>
            </select>
          </div>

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
        {complaints.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No complaints found</h3>
            <p className="text-gray-600 mb-6">
              {filters.status || filters.category 
                ? 'Try adjusting your filters or create a new complaint.'
                : 'You haven\'t submitted any complaints yet.'
              }
            </p>
            <Link
              to="/create-complaint"
              className="btn-primary inline-flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Create Your First Complaint</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((complaint) => (
                <div key={complaint._id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        {getStatusIcon(complaint.status)}
                        <h3 className="text-lg font-semibold text-gray-900">{complaint.title}</h3>
                      </div>
                    
                    <p className="text-gray-600 mb-3 line-clamp-2">{complaint.description}</p>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>Category: {complaint.category}</span>
                      <span>Created: {new Date(complaint.createdAt).toLocaleDateString()}</span>
                      {complaint.assignedTo && (
                        <span>Assigned to: {complaint.assignedTo.name}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className={`status-badge ${getPriorityColor(complaint.priority)}`}>
                        {complaint.priority}
                      </span>
                      <span className={`status-badge ${getStatusColor(complaint.status)}`}>
                        {complaint.status}
                      </span>
                    </div>
                    
                    <Link
                      to={`/complaints/${complaint._id}`}
                      className="text-purple-600 hover:text-purple-700 text-sm font-medium transition-colors"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
                
                {/* Progress indicator */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Progress</span>
                    <span>
                      {complaint.status === 'Pending' && '0%'}
                      {complaint.status === 'In Progress' && '50%'}
                      {complaint.status === 'Resolved' && '100%'}
                      {complaint.status === 'Closed' && '100%'}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        complaint.status === 'Pending' ? 'bg-yellow-500 w-0' :
                        complaint.status === 'In Progress' ? 'bg-indigo-500 w-1/2' :
                        'bg-green-500 w-full'
                      }`}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing {((pagination.currentPage - 1) * filters.limit) + 1} to{' '}
            {Math.min(pagination.currentPage * filters.limit, pagination.total)} of{' '}
            {pagination.total} results
          </p>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setFilters({ ...filters, page: pagination.currentPage - 1 })}
              disabled={pagination.currentPage === 1}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            
            <span className="text-sm text-gray-700">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>
            
            <button
              onClick={() => setFilters({ ...filters, page: pagination.currentPage + 1 })}
              disabled={pagination.currentPage === pagination.totalPages}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Complaints





