const express = require('express');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const aiService = require('../services/aiService');
const { auth, teacherAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Create complaint with AI analysis
router.post('/', auth, upload.array('attachments', 10), async (req, res) => {
  try {
    const { title, description, category, assignedTo, assignedTeachers } = req.body;
    
    // Process uploaded files
    const uploadedAttachments = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        uploadedAttachments.push({
          filename: file.originalname,
          url: `/uploads/${file.filename}`,
          uploadedAt: new Date()
        });
      });
    }
    
    // Parse assignedTeachers if it's a JSON string (from FormData)
    let parsedAssignedTeachers = [];
    if (assignedTeachers) {
      try {
        parsedAssignedTeachers = typeof assignedTeachers === 'string' 
          ? JSON.parse(assignedTeachers) 
          : assignedTeachers;
      } catch (e) {
        parsedAssignedTeachers = Array.isArray(assignedTeachers) ? assignedTeachers : [];
      }
    }
    const User = require('../models/User');

    // Get current user to check role
    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Handle multiple teacher assignment
    let finalAssignedTo = null;
    let finalAssignedTeachers = [];

    // If assignedTeachers array is provided (multiple selection)
    if (parsedAssignedTeachers && Array.isArray(parsedAssignedTeachers) && parsedAssignedTeachers.length > 0) {
      // Verify all are teachers
      const teachers = await User.find({ 
        _id: { $in: parsedAssignedTeachers },
        role: 'teacher'
      });
      
      if (teachers.length !== parsedAssignedTeachers.length) {
        return res.status(400).json({ message: 'One or more selected users are not teachers.' });
      }
      
      finalAssignedTeachers = parsedAssignedTeachers;
      finalAssignedTo = parsedAssignedTeachers[0]; // Primary teacher is first one
    }
    // If single assignedTo is provided (backward compatibility)
    else if (assignedTo) {
      const teacher = await User.findById(assignedTo);
      if (!teacher || teacher.role !== 'teacher') {
        return res.status(400).json({ message: 'Invalid teacher assignment. Please select a valid teacher.' });
      }
      finalAssignedTo = assignedTo;
      finalAssignedTeachers = [assignedTo];
    }
    // For students, at least one teacher is required
    else if (currentUser.role === 'student') {
      return res.status(400).json({ message: 'Please assign this complaint to at least one teacher' });
    }

    // AI Analysis
    const [aiCategory, sentimentAnalysis, priorityScore] = await Promise.all([
      aiService.categorizeComplaint(description),
      aiService.analyzeSentiment(description),
      aiService.calculatePriorityScore(description, '', 'Neutral') // Use default sentiment initially
    ]);

    // Use student's selected category if provided and valid, otherwise use AI-categorized category
    const validCategories = ['Academic Issues', 'Infrastructure', 'Faculty Concerns', 'Administrative', 'Hostel/Facilities', 'Examination', 'Library Services', 'Cafeteria', 'Transport', 'Other'];
    const finalCategory = category && category.trim() !== '' && validCategories.includes(category) ? category : aiCategory;

    // Determine priority based on score
    let priority = 'Medium';
    if (priorityScore >= 80) priority = 'Critical';
    else if (priorityScore >= 60) priority = 'High';
    else if (priorityScore >= 30) priority = 'Medium';
    else priority = 'Low';

    // Generate AI response suggestion
    const suggestedResponse = await aiService.generateResponse(description, finalCategory, sentimentAnalysis.sentiment);

    const complaint = new Complaint({
      user: req.userId,
      title,
      description,
      category: finalCategory,
      priority,
      priorityScore,
      sentiment: sentimentAnalysis.sentiment,
      sentimentScore: sentimentAnalysis.score,
      attachments: uploadedAttachments,
      assignedTo: finalAssignedTo,
      assignedTeachers: finalAssignedTeachers,
      aiInsights: {
        suggestedResponse,
        keyIssues: [],
        urgencyFactors: []
      }
    });

    await complaint.save();
    await complaint.populate('user', 'name email');
    if (finalAssignedTo) {
      await complaint.populate('assignedTo', 'name email department');
      if (finalAssignedTeachers.length > 0) {
        await complaint.populate('assignedTeachers', 'name email department');
      }
    }

    // Create notification for student
    const studentNotification = new Notification({
      user: req.userId,
      complaint: complaint._id,
      type: 'status_update',
      title: 'Complaint Submitted',
      message: `Your complaint "${title}" has been submitted${finalAssignedTeachers.length > 0 ? ` and assigned to ${finalAssignedTeachers.length} teacher(s)` : ''}.`
    });
    await studentNotification.save();

    // Create notification for all assigned teachers
    if (finalAssignedTeachers.length > 0) {
      const notificationPromises = finalAssignedTeachers.map(teacherId => 
        new Notification({
          user: teacherId,
          complaint: complaint._id,
          type: 'assignment',
          title: 'New Complaint Assigned',
          message: `You have been assigned a new complaint: "${title}"`
        }).save()
      );
      await Promise.all(notificationPromises);
    }

    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    // Clean up uploaded files if error occurred
    if (req.files && req.files.length > 0) {
      const fs = require('fs');
      req.files.forEach(file => {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (unlinkError) {
          console.error('Error deleting file:', unlinkError);
        }
      });
    }
    res.status(500).json({ message: error.message || 'Failed to submit complaint' });
  }
});

// Get user's complaints
router.get('/my-complaints', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category } = req.query;
    const filter = { user: req.userId };
    
    // Only add status filter if it's provided and not empty
    if (status && status.trim() !== '') {
      filter.status = status;
    }
    
    // Only add category filter if it's provided and not empty
    if (category && category.trim() !== '') {
      filter.category = category;
    }

    console.log('Filtering complaints with:', filter);

    const complaints = await Complaint.find(filter)
      .populate('assignedTo', 'name email')
      .populate('assignedTeachers', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Complaint.countDocuments(filter);

    res.json({
      complaints,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({ message: 'Failed to fetch complaints' });
  }
});

// Download attachment file (must be before /:id route)
router.get('/:id/attachments/:filename', auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check if user has access to this complaint
    if (complaint.user.toString() !== req.userId.toString() && !['management', 'teacher'].includes(req.userRole)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Find the attachment
    const decodedFilename = decodeURIComponent(req.params.filename);
    const attachment = complaint.attachments.find(
      att => att.filename === decodedFilename || att.url.includes(req.params.filename)
    );

    if (!attachment) {
      return res.status(404).json({ message: 'Attachment not found' });
    }

    const path = require('path');
    const fs = require('fs');
    const filePath = path.join(__dirname, '../uploads', path.basename(attachment.url));

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(attachment.filename)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    
    // Send file
    res.sendFile(path.resolve(filePath));
  } catch (error) {
    console.error('Download attachment error:', error);
    res.status(500).json({ message: 'Failed to download attachment' });
  }
});

// Get single complaint
router.get('/:id', auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('assignedTo', 'name email')
      .populate('assignedTeachers', 'name email department')
      .populate('messages.sender', 'name email role');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check if user has access to this complaint
    if (complaint.user._id.toString() !== req.userId.toString() && !['management', 'teacher'].includes(req.userRole)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(complaint);
  } catch (error) {
    console.error('Get complaint error:', error);
    res.status(500).json({ message: 'Failed to fetch complaint' });
  }
});

// Add message to complaint
router.post('/:id/messages', auth, async (req, res) => {
  try {
    const { content } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check access
    if (complaint.user.toString() !== req.userId.toString() && !['management', 'teacher'].includes(req.userRole)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    complaint.messages.push({
      sender: req.userId,
      content,
      isAI: false
    });

    await complaint.save();

    // Create notification for other party
    const notificationUser = complaint.user.toString() === req.userId.toString() 
      ? complaint.assignedTo 
      : complaint.user;

    if (notificationUser) {
      const notification = new Notification({
        user: notificationUser,
        complaint: complaint._id,
        type: 'new_message',
        title: 'New Message',
        message: `New message added to complaint "${complaint.title}"`
      });
      await notification.save();
    }

    res.json({ message: 'Message added successfully' });
  } catch (error) {
    console.error('Add message error:', error);
    res.status(500).json({ message: 'Failed to add message' });
  }
});

// Submit feedback
router.post('/:id/feedback', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (complaint.user.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (complaint.status !== 'Resolved') {
      return res.status(400).json({ message: 'Can only submit feedback for resolved complaints' });
    }

    complaint.feedback = {
      rating,
      comment,
      submittedAt: new Date()
    };

    await complaint.save();

    res.json({ message: 'Feedback submitted successfully' });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ message: 'Failed to submit feedback' });
  }
});

// Get AI suggested response
router.get('/:id/ai-response', auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check if user is teacher or management
    if (!['management', 'teacher'].includes(req.userRole)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const suggestedResponse = await aiService.generateResponse(
      complaint.description,
      complaint.category,
      complaint.sentiment
    );

    res.json({ suggestedResponse });
  } catch (error) {
    console.error('Get AI response error:', error);
    res.status(500).json({ message: 'Failed to generate AI response' });
  }
});

module.exports = router;

