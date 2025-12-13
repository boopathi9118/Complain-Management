import { createContext, useContext, useReducer, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from './AuthContext'

const NotificationContext = createContext()

const initialState = {
  notifications: [],
  unreadCount: 0,
  loading: false
}

const notificationReducer = (state, action) => {
  switch (action.type) {
    case 'SET_NOTIFICATIONS':
      return {
        ...state,
        notifications: action.payload,
        unreadCount: action.payload.filter(n => !n.isRead).length
      }
    case 'ADD_NOTIFICATION':
      return {
        ...state,
        notifications: [action.payload, ...state.notifications],
        unreadCount: state.unreadCount + 1
      }
    case 'MARK_READ':
      return {
        ...state,
        notifications: state.notifications.map(n => 
          n._id === action.payload ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1)
      }
    case 'MARK_ALL_READ':
      return {
        ...state,
        notifications: state.notifications.map(n => ({ ...n, isRead: true })),
        unreadCount: 0
      }
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload
      }
    default:
      return state
  }
}

export const NotificationProvider = ({ children }) => {
  const [state, dispatch] = useReducer(notificationReducer, initialState)
  const { isAuthenticated } = useAuth()

  // Fetch notifications when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications()
    }
  }, [isAuthenticated])

  const fetchNotifications = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      const response = await axios.get('/api/notifications')
      dispatch({ type: 'SET_NOTIFICATIONS', payload: response.data.notifications })
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`/api/notifications/${notificationId}/read`)
      dispatch({ type: 'MARK_READ', payload: notificationId })
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      await axios.put('/api/notifications/mark-all-read')
      dispatch({ type: 'MARK_ALL_READ' })
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    }
  }

  const sendEmailNotification = async (notificationId) => {
    try {
      await axios.post('/api/notifications/send-email', { notificationId })
      return { success: true }
    } catch (error) {
      console.error('Failed to send email notification:', error)
      return { success: false, error: error.response?.data?.message }
    }
  }

  const sendSMSNotification = async (notificationId) => {
    try {
      await axios.post('/api/notifications/send-sms', { notificationId })
      return { success: true }
    } catch (error) {
      console.error('Failed to send SMS notification:', error)
      return { success: false, error: error.response?.data?.message }
    }
  }

  const value = {
    ...state,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    sendEmailNotification,
    sendSMSNotification
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}






