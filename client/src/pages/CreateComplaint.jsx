import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import axios from 'axios'
import toast from 'react-hot-toast'
import { 
  Send, 
  Upload, 
  X, 
  Bot, 
  AlertCircle,
  CheckCircle,
  Clock,
  Zap,
  User,
  ChevronDown,
  Check
} from 'lucide-react'

const CreateComplaint = () => {
  const navigate = useNavigate()
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [aiAnalysis, setAiAnalysis] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [attachments, setAttachments] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loadingTeachers, setLoadingTeachers] = useState(true)
  const [selectedTeachers, setSelectedTeachers] = useState([])
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  
  const description = watch('description')

  useEffect(() => {
    fetchTeachers()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const fetchTeachers = async () => {
    try {
      setLoadingTeachers(true)
      const response = await axios.get('/api/admin/teachers')
      if (response.data && Array.isArray(response.data)) {
        setTeachers(response.data)
      } else {
        setTeachers([])
      }
    } catch (error) {
      console.error('Failed to fetch teachers:', error)
      setTeachers([])
      // Don't show error toast here, we'll show a message in the UI instead
    } finally {
      setLoadingTeachers(false)
    }
  }

  const handleTeacherSelection = (teacherId) => {
    setSelectedTeachers(prev => {
      if (prev.includes(teacherId)) {
        return prev.filter(id => id !== teacherId)
      } else {
        return [...prev, teacherId]
      }
    })
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      // Ensure at least one teacher is selected
      if (selectedTeachers.length === 0) {
        toast.error('Please select at least one teacher to assign this complaint')
        setLoading(false)
        return
      }

      // Create FormData for file upload
      const formData = new FormData()
      formData.append('title', data.title)
      formData.append('description', data.description)
      // Send category if selected, otherwise send empty string (AI will auto-detect)
      formData.append('category', data.category || '')
      // Priority will be automatically determined by AI analysis on the backend
      formData.append('assignedTeachers', JSON.stringify(selectedTeachers))
      
      // Append files
      attachments.forEach((attachment) => {
        if (attachment.file) {
          formData.append('attachments', attachment.file)
        }
      })

      const response = await axios.post('/api/complaints', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      
      toast.success(`Complaint submitted successfully and assigned to ${selectedTeachers.length} teacher(s)!`)
      navigate(`/complaints/${response.data.complaint._id}`)
    } catch (error) {
      console.error('Complaint submission error:', error)
      toast.error(error.response?.data?.message || 'Failed to submit complaint')
    } finally {
      setLoading(false)
    }
  }

  const analyzeWithAI = async () => {
    if (!description || description.trim().length < 10) {
      toast.error('Please enter a description with at least 10 characters')
      return
    }

    setAnalyzing(true)
    try {
      console.log('Sending AI analysis request for:', description.substring(0, 50))
      const response = await axios.post('/api/ai/analyze', { text: description.trim() })
      console.log('AI analysis response:', response.data)
      
      if (response.data) {
        setAiAnalysis(response.data)
        toast.success('AI analysis completed!')
      } else {
        throw new Error('No data received from AI analysis')
      }
    } catch (error) {
      console.error('AI analysis error details:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to analyze with AI'
      toast.error(`AI Analysis Error: ${errorMessage}`)
    } finally {
      setAnalyzing(false)
    }
  }

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files)
    const newAttachments = files.map(file => ({
      filename: file.name,
      url: URL.createObjectURL(file),
      file: file
    }))
    setAttachments([...attachments, ...newAttachments])
  }

  const removeAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index))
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

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'Positive': return <CheckCircle className="h-4 w-4" />
      case 'Neutral': return <Clock className="h-4 w-4" />
      case 'Negative': return <AlertCircle className="h-4 w-4" />
      case 'Angry': return <AlertCircle className="h-4 w-4" />
      default: return <Clock className="h-4 w-4" />
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 rounded-lg p-6 text-white shadow-xl">
        <h1 className="text-2xl font-bold mb-2">Create New Complaint</h1>
        <p className="text-purple-100">
          Describe your college-related issue and our AI will help categorize and prioritize it automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Complaint Details</h2>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                {...register('title', { required: 'Title is required' })}
                type="text"
                className="input-field"
                placeholder="Brief description of your issue"
              />
              {errors.title && (
                <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <div className="relative">
                <textarea
                  {...register('description', { 
                    required: 'Description is required',
                    minLength: { value: 10, message: 'Description must be at least 10 characters' }
                  })}
                  rows={6}
                  className="input-field resize-none"
                  placeholder="Please provide detailed information about your issue..."
                />
                <button
                  type="button"
                  onClick={analyzeWithAI}
                  disabled={analyzing || !description || description.length < 10}
                  className="absolute top-2 right-2 p-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
                  title="Analyze with AI"
                >
                  {analyzing ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.description && (
                <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>
              )}
            </div>

            {/* AI Analysis Results */}
            {aiAnalysis && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center mb-3">
                  <Zap className="h-5 w-5 text-purple-600 mr-2" />
                  <h3 className="font-medium text-purple-900">AI Analysis Results</h3>
                </div>
                
                <div className="flex items-center space-x-2">
                  <p className="text-sm text-gray-600">Sentiment:</p>
                  <div className="flex items-center space-x-2">
                    <span className={getSentimentColor(aiAnalysis.sentiment)}>
                      {getSentimentIcon(aiAnalysis.sentiment)}
                    </span>
                    <span className={`font-medium ${getSentimentColor(aiAnalysis.sentiment)}`}>
                      {aiAnalysis.sentiment}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                {...register('category')}
                className="input-field"
                defaultValue=""
              >
                <option value="">Select category (optional - AI will auto-detect)</option>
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
              <p className="text-xs text-gray-500 mt-1">
                Select a category or leave empty to let AI automatically categorize your complaint
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assign To Teacher(s) * 
                <span className="text-xs text-gray-500 ml-2">(Select one or more)</span>
              </label>
              {loadingTeachers ? (
                <div className="input-field flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                  <span className="ml-2 text-gray-600">Loading teachers from database...</span>
                </div>
              ) : teachers.length === 0 ? (
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                  <p className="text-sm text-gray-600 text-center py-2">
                    No teachers registered yet. Please contact administrator.
                  </p>
                </div>
              ) : (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className={`w-full input-field flex items-center justify-between ${
                      selectedTeachers.length > 0 ? 'border-purple-500 bg-purple-50' : ''
                    }`}
                  >
                    <span className="text-sm text-gray-700">
                      {selectedTeachers.length === 0
                        ? 'Select teacher(s)...'
                        : `${selectedTeachers.length} teacher(s) selected`}
                    </span>
                    <ChevronDown 
                      className={`h-4 w-4 text-gray-500 transition-transform ${
                        dropdownOpen ? 'transform rotate-180' : ''
                      }`}
                    />
                  </button>
                  
                  {dropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      <div className="p-2 space-y-1">
                        {teachers.map((teacher) => {
                          const teacherId = teacher._id || teacher.id
                          const displayName = teacher.department 
                            ? `${teacher.name} - ${teacher.department}`
                            : teacher.name
                          const isSelected = selectedTeachers.includes(teacherId)
                          return (
                            <label
                              key={teacherId}
                              className={`flex items-center p-2 rounded-lg cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-purple-100 hover:bg-purple-200'
                                  : 'hover:bg-gray-100'
                              }`}
                            >
                              <div className={`flex items-center justify-center w-5 h-5 border-2 rounded mr-3 ${
                                isSelected 
                                  ? 'bg-purple-600 border-purple-600' 
                                  : 'border-gray-300'
                              }`}>
                                {isSelected && (
                                  <Check className="h-3 w-3 text-white" />
                                )}
                              </div>
                              <span className="text-sm font-medium text-gray-900 flex-1">
                                {displayName}
                              </span>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleTeacherSelection(teacherId)}
                                className="sr-only"
                              />
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  
                  {selectedTeachers.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedTeachers.map((teacherId) => {
                        const teacher = teachers.find(t => (t._id || t.id) === teacherId)
                        if (!teacher) return null
                        const displayName = teacher.department 
                          ? `${teacher.name} - ${teacher.department}`
                          : teacher.name
                        return (
                          <span
                            key={teacherId}
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                          >
                            {displayName}
                            <button
                              type="button"
                              onClick={() => handleTeacherSelection(teacherId)}
                              className="ml-2 text-purple-600 hover:text-purple-800"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
              {selectedTeachers.length === 0 && !loadingTeachers && teachers.length > 0 && (
                <p className="text-xs text-red-600 mt-2">
                  Please select at least one teacher
                </p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Select one or more teachers who should handle this complaint
              </p>
            </div>
          </div>
        </div>

        {/* File Attachments */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Attachments (Optional)</h2>
          
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Upload screenshots, documents, or other relevant files
              </p>
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                accept="image/*,.pdf,.doc,.docx,.txt"
              />
              <label
                htmlFor="file-upload"
                className="btn-secondary cursor-pointer"
              >
                Choose Files
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Attached Files:</p>
                {attachments.map((attachment, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-purple-100 rounded">
                        <Upload className="h-4 w-4 text-purple-600" />
                      </div>
                      <span className="text-sm text-gray-900">{attachment.filename}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(index)}
                      className="p-1 text-red-600 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || selectedTeachers.length === 0}
            className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Submit Complaint</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateComplaint

