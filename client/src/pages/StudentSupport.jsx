import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'
import toast from 'react-hot-toast'
import {
  MessageSquare,
  Send,
  Search,
  User,
  Users,
  ArrowLeft,
  Edit2,
  CheckCircle
} from 'lucide-react'

const StudentSupport = () => {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [availableUsers, setAvailableUsers] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showUserList, setShowUserList] = useState(false)
  const [editingSubject, setEditingSubject] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const messagesEndRef = useRef(null)
  const messageInputRef = useRef(null)

  useEffect(() => {
    if (user) {
      fetchConversations()
      fetchAvailableUsers()
      
      // Auto-refresh conversations list every 10 seconds
      const interval = setInterval(() => {
        fetchConversations()
      }, 10000)
      
      return () => clearInterval(interval)
    }
  }, [user])

  useEffect(() => {
    if (selectedConversation?._id) {
      fetchConversationDetails(selectedConversation._id)
      // Auto-refresh conversation every 5 seconds
      const interval = setInterval(() => {
        if (selectedConversation?._id) {
          fetchConversationDetails(selectedConversation._id)
        }
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [selectedConversation?._id])

  useEffect(() => {
    scrollToBottom()
  }, [selectedConversation?.messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchConversations = async () => {
    try {
      setLoading(true)
      console.log('Fetching conversations for user:', user?.role, user?._id)
      const response = await axios.get('/api/student-support/conversations')
      console.log('Conversations response:', response.data)
      setConversations(response.data.conversations || [])
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
      console.error('Error response:', error.response?.data)
      if (error.response?.status === 403) {
        toast.error('Access denied. Only teachers and students can access this feature.')
      } else if (error.response?.status === 401) {
        toast.error('Please login to access this feature')
      } else {
        toast.error(error.response?.data?.message || 'Failed to load conversations')
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableUsers = async () => {
    try {
      const response = await axios.get('/api/student-support/users')
      console.log('Available users response:', response.data)
      setAvailableUsers(response.data.users || [])
    } catch (error) {
      console.error('Failed to fetch users:', error)
      console.error('Error response:', error.response?.data)
    }
  }

  const fetchConversationDetails = async (conversationId) => {
    try {
      const response = await axios.get(`/api/student-support/conversation-id/${conversationId}`)
      const updatedConversation = response.data.conversation
      setSelectedConversation(updatedConversation)
      
      // Update in conversations list
      setConversations(prev => 
        prev.map(conv => 
          conv._id === conversationId ? updatedConversation : conv
        )
      )
      
      // Scroll to bottom if there are messages
      if (updatedConversation.messages && updatedConversation.messages.length > 0) {
        setTimeout(() => scrollToBottom(), 100)
      }
    } catch (error) {
      console.error('Failed to fetch conversation details:', error)
    }
  }

  const startConversation = async (otherUserId) => {
    try {
      const response = await axios.get(`/api/student-support/conversation/${otherUserId}`)
      const conversation = response.data.conversation
      setSelectedConversation(conversation)
      setShowUserList(false)
      
      // Add to conversations list if not already there
      if (!conversations.find(c => c._id === conversation._id)) {
        setConversations(prev => [conversation, ...prev])
      }
      
      // Focus message input
      setTimeout(() => {
        messageInputRef.current?.focus()
      }, 100)
    } catch (error) {
      console.error('Failed to start conversation:', error)
      toast.error('Failed to start conversation')
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !selectedConversation) return

    try {
      setSending(true)
      const response = await axios.post(
        `/api/student-support/conversation/${selectedConversation._id}/message`,
        { content: newMessage }
      )
      
      const updatedConversation = response.data.conversation
      setSelectedConversation(updatedConversation)
      setNewMessage('')
      
      // Update in conversations list and move to top (most recent first)
      setConversations(prev => {
        const filtered = prev.filter(conv => conv._id !== selectedConversation._id)
        return [updatedConversation, ...filtered]
      })
      
      // Scroll to bottom to show new message
      setTimeout(() => scrollToBottom(), 100)
      
      messageInputRef.current?.focus()
      toast.success('Message sent successfully')
    } catch (error) {
      console.error('Failed to send message:', error)
      toast.error(error.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const updateSubject = async () => {
    if (!selectedConversation || !newSubject.trim()) return

    try {
      const response = await axios.put(
        `/api/student-support/conversation/${selectedConversation._id}/subject`,
        { subject: newSubject }
      )
      setSelectedConversation(response.data.conversation)
      setEditingSubject(false)
      setNewSubject('')
      toast.success('Subject updated')
    } catch (error) {
      console.error('Failed to update subject:', error)
      toast.error('Failed to update subject')
    }
  }

  const getOtherUser = (conversation) => {
    if (user?.role === 'teacher') {
      return conversation.student
    }
    return conversation.teacher
  }

  const filteredUsers = availableUsers.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredConversations = conversations.filter(conv => {
    const otherUser = getOtherUser(conv)
    return otherUser.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           otherUser.email.toLowerCase().includes(searchQuery.toLowerCase())
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-120px)] bg-gray-50 rounded-lg overflow-hidden">
      {/* Sidebar - Conversations List */}
      <div className="w-1/3 border-r border-gray-200 bg-white flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold flex items-center">
              <MessageSquare className="h-5 w-5 mr-2" />
              Student Support
            </h2>
            <button
              onClick={() => setShowUserList(!showUserList)}
              className="p-2 hover:bg-purple-700 rounded-lg transition-colors"
              title={user?.role === 'teacher' ? 'Start conversation with student' : 'Start conversation with teacher'}
            >
              <Users className="h-5 w-5" />
            </button>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-purple-200" />
            <input
              type="text"
              placeholder={showUserList ? "Search users..." : "Search conversations..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-purple-700/50 border border-purple-500 rounded-lg text-white placeholder-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-300"
            />
          </div>
        </div>

        {/* User List or Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {showUserList ? (
            <div className="p-2">
              <div className="flex items-center justify-between mb-2 px-2">
                <h3 className="text-sm font-semibold text-gray-700">
                  {user?.role === 'teacher' ? 'Students with Complaints' : 'Select Teacher'}
                </h3>
                <button
                  onClick={() => setShowUserList(false)}
                  className="text-sm text-purple-600 hover:text-purple-700"
                >
                  Back to conversations
                </button>
              </div>
              {filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <User className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p className="font-medium">
                    {user?.role === 'teacher' 
                      ? 'No students with complaints assigned to you' 
                      : 'No teachers found'}
                  </p>
                  {user?.role === 'teacher' && (
                    <p className="text-xs mt-2 text-gray-400">
                      Students who have filed complaints assigned to you will appear here
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredUsers.map((userItem) => (
                    <button
                      key={userItem._id}
                      onClick={() => startConversation(userItem._id)}
                      className="w-full text-left p-3 hover:bg-purple-50 rounded-lg transition-colors border border-transparent hover:border-purple-200"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{userItem.name}</div>
                          <div className="text-sm text-gray-600">{userItem.email}</div>
                          {userItem.department && (
                            <div className="text-xs text-gray-500 mt-1">{userItem.department}</div>
                          )}
                          {userItem.year && userItem.course && (
                            <div className="text-xs text-gray-500">{userItem.year} - {userItem.course}</div>
                          )}
                        </div>
                        <MessageSquare className="h-4 w-4 text-purple-500 ml-2" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-2">
              {filteredConversations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p className="font-medium">No conversations yet</p>
                  <p className="text-sm mt-1">Click the users icon to start a conversation</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredConversations.map((conversation) => {
                    const otherUser = getOtherUser(conversation)
                    const lastMessage = conversation.messages[conversation.messages.length - 1]
                    const unreadCount = conversation.messages.filter(
                      msg => msg.sender.toString() !== user?._id && !msg.isRead
                    ).length

                    return (
                      <button
                        key={conversation._id}
                        onClick={() => setSelectedConversation(conversation)}
                        className={`w-full text-left p-3 rounded-lg transition-colors border ${
                          selectedConversation?._id === conversation._id
                            ? 'bg-purple-100 border-purple-300'
                            : 'hover:bg-gray-50 border-transparent hover:border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 truncate">{otherUser.name}</div>
                            <div className="text-xs text-gray-500 truncate">{conversation.subject}</div>
                            {lastMessage && (
                              <div className="text-sm text-gray-600 truncate mt-1">
                                {lastMessage.content}
                              </div>
                            )}
                          </div>
                          <div className="ml-2 flex flex-col items-end">
                            {lastMessage && (
                              <div className="text-xs text-gray-500">
                                {new Date(lastMessage.timestamp).toLocaleDateString()}
                              </div>
                            )}
                            {unreadCount > 0 && (
                              <span className="mt-1 bg-purple-600 text-white text-xs rounded-full px-2 py-0.5">
                                {unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-indigo-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="md:hidden p-2 hover:bg-purple-100 rounded-lg"
                  >
                    <ArrowLeft className="h-5 w-5 text-gray-600" />
                  </button>
                  <div>
                    <div className="font-semibold text-gray-900">
                      {getOtherUser(selectedConversation).name}
                    </div>
                    <div className="text-sm text-gray-600">
                      {getOtherUser(selectedConversation).email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {editingSubject ? (
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        placeholder="Enter subject"
                        className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        onKeyPress={(e) => e.key === 'Enter' && updateSubject()}
                      />
                      <button
                        onClick={updateSubject}
                        className="p-1 text-green-600 hover:bg-green-100 rounded"
                      >
                        <CheckCircle className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingSubject(false)
                          setNewSubject('')
                        }}
                        className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="text-sm text-gray-600 px-3 py-1 bg-white rounded-lg border border-gray-200">
                        {selectedConversation.subject}
                      </div>
                      <button
                        onClick={() => {
                          setEditingSubject(true)
                          setNewSubject(selectedConversation.subject)
                        }}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg hover:text-purple-600"
                        title="Edit subject"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {selectedConversation.messages.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <MessageSquare className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                  <p className="font-medium">No messages yet</p>
                  <p className="text-sm mt-1">Start the conversation by sending a message</p>
                </div>
              ) : (
                selectedConversation.messages.map((message, index) => {
                  const senderId = message.sender?._id?.toString() || message.sender?.toString() || message.sender
                  const userId = user?._id?.toString() || user?.id?.toString()
                  const isOwnMessage = senderId === userId
                  
                  return (
                    <div
                      key={index}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg px-4 py-2 ${
                          isOwnMessage
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <div className="text-sm whitespace-pre-wrap break-words">
                          {message.content}
                        </div>
                        <div
                          className={`text-xs mt-1 ${
                            isOwnMessage ? 'text-purple-200' : 'text-gray-500'
                          }`}
                        >
                          {new Date(message.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={sendMessage} className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-end space-x-2">
                <textarea
                  ref={messageInputRef}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  rows={3}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
                >
                  <Send className="h-5 w-5" />
                  <span>Send</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <p className="font-medium text-lg">Select a conversation</p>
              <p className="text-sm mt-1">Choose a conversation from the sidebar or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default StudentSupport

