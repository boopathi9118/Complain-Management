const express = require('express');
const StudentSupport = require('../models/StudentSupport');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Middleware to restrict access - only teachers and students, NO management
const teacherStudentOnly = (req, res, next) => {
  if (req.userRole === 'management') {
    return res.status(403).json({ message: 'Access denied. Management cannot access student support conversations.' });
  }
  if (!['teacher', 'student'].includes(req.userRole)) {
    return res.status(403).json({ message: 'Access denied. Only teachers and students can access this feature.' });
  }
  next();
};

// Get all conversations for current user
router.get('/conversations', auth, teacherStudentOnly, async (req, res) => {
  try {
    let conversations;
    
    if (req.userRole === 'teacher') {
      // Teachers see conversations with all their students
      conversations = await StudentSupport.find({ teacher: req.userId })
        .populate('student', 'name email department year course')
        .populate('teacher', 'name email department')
        .populate('messages.sender', 'name email')
        .sort({ lastMessageAt: -1 });
    } else {
      // Students see conversations with all their teachers
      conversations = await StudentSupport.find({ student: req.userId })
        .populate('teacher', 'name email department')
        .populate('student', 'name email department year course')
        .populate('messages.sender', 'name email')
        .sort({ lastMessageAt: -1 });
    }

    res.json({ conversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Failed to fetch conversations' });
  }
});

// Get or create a conversation between teacher and student
router.get('/conversation/:otherUserId', auth, teacherStudentOnly, async (req, res) => {
  try {
    const { otherUserId } = req.params;
    const otherUser = await User.findById(otherUserId);
    
    if (!otherUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Validate that the other user is the opposite role
    if (req.userRole === 'teacher' && otherUser.role !== 'student') {
      return res.status(400).json({ message: 'Can only start conversation with a student' });
    }
    if (req.userRole === 'student' && otherUser.role !== 'teacher') {
      return res.status(400).json({ message: 'Can only start conversation with a teacher' });
    }

    let conversation;
    if (req.userRole === 'teacher') {
      conversation = await StudentSupport.findOne({
        teacher: req.userId,
        student: otherUserId
      });
    } else {
      conversation = await StudentSupport.findOne({
        teacher: otherUserId,
        student: req.userId
      });
    }

    // Create conversation if it doesn't exist
    if (!conversation) {
      try {
        conversation = new StudentSupport({
          teacher: req.userRole === 'teacher' ? req.userId : otherUserId,
          student: req.userRole === 'student' ? req.userId : otherUserId,
          subject: 'General Support'
        });
        await conversation.save();
      } catch (error) {
        // Handle duplicate key error (race condition)
        if (error.code === 11000) {
          if (req.userRole === 'teacher') {
            conversation = await StudentSupport.findOne({
              teacher: req.userId,
              student: otherUserId
            });
          } else {
            conversation = await StudentSupport.findOne({
              teacher: otherUserId,
              student: req.userId
            });
          }
        } else {
          throw error;
        }
      }
    }

    await conversation.populate('teacher', 'name email department');
    await conversation.populate('student', 'name email department year course');
    await conversation.populate('messages.sender', 'name email');

    res.json({ conversation });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Failed to fetch conversation' });
  }
});

// Get specific conversation by ID
router.get('/conversation-id/:conversationId', auth, teacherStudentOnly, async (req, res) => {
  try {
    const conversation = await StudentSupport.findById(req.params.conversationId)
      .populate('teacher', 'name email department')
      .populate('student', 'name email department year course')
      .populate('messages.sender', 'name email');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Verify access - user must be either teacher or student in this conversation
    const teacherId = conversation.teacher._id?.toString() || conversation.teacher.toString();
    const studentId = conversation.student._id?.toString() || conversation.student.toString();
    const userId = req.userId.toString();
    
    if (teacherId !== userId && studentId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Mark messages as read for the current user
    conversation.messages.forEach(msg => {
      if (msg.sender.toString() !== req.userId.toString()) {
        msg.isRead = true;
      }
    });
    await conversation.save();

    res.json({ conversation });
  } catch (error) {
    console.error('Get conversation by ID error:', error);
    res.status(500).json({ message: 'Failed to fetch conversation' });
  }
});

// Send a message in a conversation
router.post('/conversation/:conversationId/message', auth, teacherStudentOnly, async (req, res) => {
  try {
    const { content } = req.body;
    const conversation = await StudentSupport.findById(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Verify access
    if (conversation.teacher.toString() !== req.userId.toString() && 
        conversation.student.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Add message
    conversation.messages.push({
      sender: req.userId,
      content,
      isRead: false
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    // Determine recipient (the other user in the conversation)
    const recipientId = conversation.teacher.toString() === req.userId.toString() 
      ? conversation.student 
      : conversation.teacher;

    // Create notification for recipient (using a dummy complaint ID since Notification requires it)
    // We'll use a special approach: create notification with a placeholder complaint
    // Or better: find any complaint between this teacher-student pair to link the notification
    try {
      let linkedComplaint = null;
      if (req.userRole === 'teacher') {
        // Find any complaint from this student assigned to this teacher
        linkedComplaint = await Complaint.findOne({
          user: conversation.student,
          $or: [
            { assignedTo: conversation.teacher },
            { assignedTeachers: conversation.teacher }
          ]
        }).select('_id');
      } else {
        // Find any complaint from this student assigned to this teacher
        linkedComplaint = await Complaint.findOne({
          user: conversation.student,
          $or: [
            { assignedTo: conversation.teacher },
            { assignedTeachers: conversation.teacher }
          ]
        }).select('_id');
      }

      // Create notification if we found a linked complaint
      if (linkedComplaint) {
        const senderName = req.userRole === 'teacher' ? 'Your teacher' : 'A student';
        const notification = new Notification({
          user: recipientId,
          complaint: linkedComplaint._id,
          type: 'new_message',
          title: 'New Message in Student Support',
          message: `${senderName} sent you a message: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`
        });
        await notification.save();
      }
    } catch (notifError) {
      // Don't fail message sending if notification fails
      console.error('Failed to create notification:', notifError);
    }

    await conversation.populate('teacher', 'name email department');
    await conversation.populate('student', 'name email department year course');
    await conversation.populate('messages.sender', 'name email');

    res.json({ 
      message: 'Message sent successfully',
      conversation 
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// Get list of students (for teachers) or teachers (for students)
router.get('/users', auth, teacherStudentOnly, async (req, res) => {
  try {
    let users;
    
    if (req.userRole === 'teacher') {
      // Teachers see only students who have complaints assigned to them
      const complaints = await Complaint.find({
        $or: [
          { assignedTo: req.userId },
          { assignedTeachers: req.userId }
        ]
      }).select('user').lean();
      
      // Get unique student IDs
      const studentIds = [...new Set(complaints.map(c => c.user.toString()).filter(id => id))];
      
      if (studentIds.length === 0) {
        users = [];
      } else {
        users = await User.find({ 
          _id: { $in: studentIds },
          role: 'student',
          isActive: true 
        })
          .select('name email department year course')
          .sort({ name: 1 });
      }
    } else {
      // Students see all teachers
      users = await User.find({ role: 'teacher', isActive: true })
        .select('name email department')
        .sort({ name: 1 });
    }

    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// Update conversation subject
router.put('/conversation/:conversationId/subject', auth, teacherStudentOnly, async (req, res) => {
  try {
    const { subject } = req.body;
    const conversation = await StudentSupport.findById(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Verify access
    if (conversation.teacher.toString() !== req.userId.toString() && 
        conversation.student.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    conversation.subject = subject;
    await conversation.save();

    res.json({ message: 'Subject updated successfully', conversation });
  } catch (error) {
    console.error('Update subject error:', error);
    res.status(500).json({ message: 'Failed to update subject' });
  }
});

// Mark conversation as read
router.put('/conversation/:conversationId/read', auth, teacherStudentOnly, async (req, res) => {
  try {
    const conversation = await StudentSupport.findById(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Verify access
    if (conversation.teacher.toString() !== req.userId.toString() && 
        conversation.student.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Mark all messages from other user as read
    conversation.messages.forEach(msg => {
      if (msg.sender.toString() !== req.userId.toString()) {
        msg.isRead = true;
      }
    });
    
    await conversation.save();

    res.json({ message: 'Conversation marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Failed to mark as read' });
  }
});

module.exports = router;

