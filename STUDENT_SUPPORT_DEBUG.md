# Student Support Debugging Guide

## Issues Fixed

1. **Route Protection**: Changed `role` to `roles` in `App.jsx` for array-based role checking
2. **useEffect Dependencies**: Added proper dependencies to prevent infinite loops
3. **Error Handling**: Improved error messages and logging
4. **Access Control**: Fixed conversation access verification in backend

## How to Test

1. **As a Teacher**:
   - Login as a teacher
   - Go to Teacher Dashboard
   - Click "Student Support" card
   - Should see list of students
   - Can start new conversation with any student

2. **As a Student**:
   - Login as a student
   - Navigate to `/student-support`
   - Should see list of teachers
   - Can start new conversation with any teacher

3. **As Management**:
   - Login as management
   - Try to access `/student-support`
   - Should be blocked with 403 error

## Common Issues

### Issue: "Access denied" error
**Solution**: Check that user role is 'teacher' or 'student', not 'management'

### Issue: "Failed to load conversations"
**Solution**: 
- Check browser console for detailed error
- Verify server is running
- Check MongoDB connection
- Verify JWT token is valid

### Issue: Page not loading
**Solution**:
- Check if route is registered in `App.jsx`
- Verify `ProtectedRoute` is using `roles` not `role` for arrays
- Check browser console for React errors

### Issue: Messages not sending
**Solution**:
- Check network tab in browser dev tools
- Verify conversation ID is correct
- Check server logs for errors

## Backend Routes

- `GET /api/student-support/conversations` - Get all conversations
- `GET /api/student-support/users` - Get available users (students for teachers, teachers for students)
- `GET /api/student-support/conversation/:otherUserId` - Get or create conversation
- `GET /api/student-support/conversation-id/:conversationId` - Get conversation by ID
- `POST /api/student-support/conversation/:conversationId/message` - Send message
- `PUT /api/student-support/conversation/:conversationId/subject` - Update subject
- `PUT /api/student-support/conversation/:conversationId/read` - Mark as read

## Frontend Routes

- `/student-support` - Main student support page (protected for teachers and students only)

## Database Model

- Collection: `studentsupports`
- Fields: `teacher`, `student`, `subject`, `messages[]`, `isActive`, `lastMessageAt`

