import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { 
  Clock, 
  CheckCircle, 
  AlertCircle,
  User,
  Bot,
  MessageSquare,
  Send,
  Star,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2
} from 'lucide-react'

const ComplaintDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [complaint, setComplaint] = useState(null)
  const [loading, setLoading] = useState(true)
  const [newMessage, setNewMessage] = useState('')
  const [sendingMessage, setSendingMessage] = useState(false)
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' })
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [resolvingComplaint, setResolvingComplaint] = useState(false)

  useEffect(() => {
    fetchComplaint()
  }, [id])

  const fetchComplaint = async () => {
    try {
      const response = await axios.get(`/api/complaints/${id}`)
      setComplaint(response.data)
    } catch (error) {
      console.error('Failed to fetch complaint:', error)
      toast.error('Failed to fetch complaint details')
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    setSendingMessage(true)
    try {
      await axios.post(`/api/complaints/${id}/messages`, {
        content: newMessage
      })
      setNewMessage('')
      fetchComplaint()
      toast.success('Message sent successfully')
    } catch (error) {
      toast.error('Failed to send message')
    } finally {
      setSendingMessage(false)
    }
  }

  const submitFeedback = async (e) => {
    e.preventDefault()
    if (feedback.rating === 0) {
      toast.error('Please select a rating')
      return
    }

    setSubmittingFeedback(true)
    try {
      await axios.post(`/api/complaints/${id}/feedback`, feedback)
      toast.success('Feedback submitted successfully')
      fetchComplaint()
    } catch (error) {
      toast.error('Failed to submit feedback')
    } finally {
      setSubmittingFeedback(false)
    }
  }

  const markAsSolved = async () => {
    if (!window.confirm('Are you sure you want to mark this complaint as solved?')) {
      return
    }

    setResolvingComplaint(true)
    try {
      await axios.put(`/api/admin/complaints/${id}/status`, {
        status: 'Resolved',
        resolution: 'Complaint resolved by teacher'
      })
      toast.success('Complaint marked as solved!')
      fetchComplaint()
    } catch (error) {
      console.error('Failed to mark as solved:', error)
      toast.error(error.response?.data?.message || 'Failed to mark complaint as solved')
    } finally {
      setResolvingComplaint(false)
    }
  }

  // Check if current user is assigned to this complaint (teacher or management)
  const isAssignedTeacher = () => {
    if (!user || !complaint) return false
    const userId = user._id || user.id
    if (!userId) return false
    
    // Management can always mark as solved
    if (user.role === 'management') return true
    
    // Teachers can mark if they are assigned
    if (user.role === 'teacher') {
      const assignedToId = complaint.assignedTo?._id?.toString() || complaint.assignedTo?.toString()
      const assignedTeachersIds = complaint.assignedTeachers?.map(t => 
        t._id?.toString() || t.toString()
      ) || []
      
      return assignedToId === userId || assignedTeachersIds.includes(userId.toString())
    }
    
    return false
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return <Clock className="h-5 w-5 text-yellow-500" />
      case 'In Progress':
        return <AlertCircle className="h-5 w-5 text-indigo-500" />
      case 'Resolved':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-500" />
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

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'Positive': return 'text-green-600'
      case 'Neutral': return 'text-indigo-600'
      case 'Negative': return 'text-orange-600'
      case 'Angry': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!complaint) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">Complaint not found</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 rounded-lg p-6 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">{complaint.title}</h1>
            <p className="text-purple-100">
              Created on {new Date(complaint.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <span className={`status-badge ${getPriorityColor(complaint.priority)}`}>
              {complaint.priority}
            </span>
            <span className={`status-badge ${getStatusColor(complaint.status)}`}>
              {complaint.status}
            </span>
          </div>
        </div>
      </div>

      {/* Complaint Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Description</h2>
            <p className="text-gray-700 whitespace-pre-wrap">{complaint.description}</p>
          </div>

          {/* Attachments */}
          {complaint.attachments && complaint.attachments.length > 0 && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Attachments</h2>
              <div className="space-y-4">
                {complaint.attachments.map((attachment, index) => {
                  const isImage = /\.(jpg|jpeg|png|gif)$/i.test(attachment.filename);
                  // Construct file URL
                  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                  const viewUrl = attachment.url.startsWith('http') 
                    ? attachment.url 
                    : `${apiBaseUrl}${attachment.url}`;
                  
                  return (
                    <div key={index} className="space-y-3">
                      {/* File Display */}
                      <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        {isImage ? (
                          <div className="space-y-2">
                            <img 
                              src={viewUrl} 
                              alt={attachment.filename}
                              className="w-full h-48 object-cover rounded-lg cursor-pointer"
                              onClick={() => window.open(viewUrl, '_blank')}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                if (e.target.nextSibling) {
                                  e.target.nextSibling.style.display = 'flex';
                                }
                              }}
                            />
                            <div className="hidden items-center justify-center h-48 bg-gray-100 rounded-lg">
                              <p className="text-gray-500">Image not available</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900 truncate" title={attachment.filename}>
                                {attachment.filename}
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(attachment.uploadedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-3">
                            <div className="p-3 bg-purple-100 rounded-lg">
                              <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate" title={attachment.filename}>
                                {attachment.filename}
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(attachment.uploadedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Action Button - Outside the file card */}
                      <div className="flex items-center justify-end">
                        <a
                          href={viewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center space-x-1 px-4 py-2 border border-purple-200 rounded hover:bg-purple-50 transition-colors"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span>View</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* AI Analysis */}
          <div className="card">
            <div className="flex items-center mb-4">
              <Bot className="h-5 w-5 text-purple-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-900">AI Analysis</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600">Category</p>
                <p className="font-medium text-gray-900">{complaint.category}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Sentiment</p>
                <p className={`font-medium ${getSentimentColor(complaint.sentiment)}`}>
                  {complaint.sentiment}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Priority Score</p>
                <p className="font-medium text-gray-900">{complaint.priorityScore}/100</p>
              </div>
            </div>

            {complaint.aiInsights?.suggestedResponse && (
              <div className="mt-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
                <h3 className="font-medium text-purple-900 mb-2">AI Suggested Response</h3>
                <p className="text-purple-800 text-sm">{complaint.aiInsights.suggestedResponse}</p>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Messages</h2>
            
            <div className="space-y-4 mb-6">
              {complaint.messages.map((message, index) => (
                <div key={index} className={`flex ${message.sender._id === complaint.user._id ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    message.sender._id === complaint.user._id 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-gray-200 text-gray-900'
                  }`}>
                    <div className="flex items-center space-x-2 mb-1">
                      {message.isAI && <Bot className="h-3 w-3" />}
                      <span className="text-xs font-medium">
                        {message.sender.name}
                      </span>
                    </div>
                    <p className="text-sm">{message.content}</p>
                    <p className="text-xs opacity-75 mt-1">
                      {new Date(message.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Form */}
            <form onSubmit={sendMessage} className="flex space-x-4">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="input-field flex-1"
                disabled={sendingMessage}
              />
              <button
                type="submit"
                disabled={sendingMessage || !newMessage.trim()}
                className="btn-primary flex items-center space-x-2"
              >
                {sendingMessage ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Complaint Info */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Complaint Info</h2>
            
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(complaint.status)}
                  <span className="font-medium text-gray-900">{complaint.status}</span>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Priority</p>
                <span className={`status-badge ${getPriorityColor(complaint.priority)}`}>
                  {complaint.priority}
                </span>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Category</p>
                <p className="font-medium text-gray-900">{complaint.category}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Assigned To</p>
                {complaint.assignedTeachers && complaint.assignedTeachers.length > 0 ? (
                  <div className="space-y-1">
                    {complaint.assignedTeachers.map((teacher, index) => (
                      <p key={teacher._id || index} className="font-medium text-gray-900">
                        {teacher.name} {teacher.department ? `- ${teacher.department}` : ''}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="font-medium text-gray-900">
                    {complaint.assignedTo?.name || 'Unassigned'}
                  </p>
                )}
              </div>
            </div>

            {/* Mark as Solved Button for Teachers */}
            {isAssignedTeacher() && complaint.status !== 'Resolved' && complaint.status !== 'Closed' && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <button
                  onClick={markAsSolved}
                  disabled={resolvingComplaint}
                  className="w-full btn-primary flex items-center justify-center space-x-2"
                >
                  {resolvingComplaint ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Marking as Solved...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Mark as Solved</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Customer Info */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer Info</h2>
            
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{complaint.user.name}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{complaint.user.email}</p>
              </div>
              
              {complaint.user.phone && (
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium text-gray-900">{complaint.user.phone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Resolution */}
          {complaint.resolution && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Resolution</h2>
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Description</p>
                  <p className="font-medium text-gray-900">{complaint.resolution.description}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Resolved At</p>
                  <p className="font-medium text-gray-900">
                    {new Date(complaint.resolution.resolvedAt).toLocaleString()}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Resolved By</p>
                  <p className="font-medium text-gray-900">{complaint.resolution.resolvedBy?.name}</p>
                </div>
              </div>
            </div>
          )}

          {/* Feedback */}
          {complaint.status === 'Resolved' && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Feedback</h2>
              
              {complaint.feedback ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < complaint.feedback.rating
                              ? 'text-yellow-400 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-600">
                      {complaint.feedback.rating}/5
                    </span>
                  </div>
                  
                  {complaint.feedback.comment && (
                    <div>
                      <p className="text-sm text-gray-600">Comment</p>
                      <p className="font-medium text-gray-900">{complaint.feedback.comment}</p>
                    </div>
                  )}
                  
                  <div>
                    <p className="text-sm text-gray-600">Submitted</p>
                    <p className="font-medium text-gray-900">
                      {new Date(complaint.feedback.submittedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitFeedback} className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Rating</p>
                    <div className="flex space-x-1">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => setFeedback({ ...feedback, rating })}
                          className={`h-8 w-8 rounded ${
                            rating <= feedback.rating
                              ? 'bg-yellow-400 text-white'
                              : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          <Star className="h-4 w-4 mx-auto" />
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Comment (Optional)</label>
                    <textarea
                      value={feedback.comment}
                      onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                      rows={3}
                      className="input-field"
                      placeholder="Share your experience..."
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={submittingFeedback || feedback.rating === 0}
                    className="btn-primary w-full"
                  >
                    {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ComplaintDetail





