const express = require('express');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Notification = require('../models/Notification');
const aiService = require('../services/aiService');
const { auth, adminAuth, teacherAuth } = require('../middleware/auth');

const router = express.Router();

// Get all complaints (management/teacher)
router.get('/complaints', auth, teacherAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category, priority, assignedTo } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    
    // If user is a teacher (not management), show only complaints assigned to them
    if (req.userRole === 'teacher') {
      filter.$or = [
        { assignedTo: req.userId },
        { assignedTeachers: req.userId }
      ];
    }
    // If management wants to filter by specific teacher
    else if (assignedTo && req.userRole === 'management') {
      filter.$or = [
        { assignedTo: assignedTo },
        { assignedTeachers: assignedTo }
      ];
    }
    // Management sees all complaints if no filter specified

    const complaints = await Complaint.find(filter)
      .populate('user', 'name email phone')
      .populate('assignedTo', 'name email department')
      .populate('assignedTeachers', 'name email department')
      .sort({ priorityScore: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Complaint.countDocuments(filter);

    res.json({
      complaints,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get all complaints error:', error);
    res.status(500).json({ message: 'Failed to fetch complaints' });
  }
});

// Update complaint status
router.put('/complaints/:id/status', auth, teacherAuth, async (req, res) => {
  try {
    const { status, resolution } = req.body;
    const complaint = await Complaint.findById(req.params.id)
      .populate('assignedTo')
      .populate('assignedTeachers');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Verify teacher has permission (either assigned or management)
    const User = require('../models/User');
    const currentUser = await User.findById(req.userId);
    
    if (currentUser.role !== 'management') {
      // For teachers, check if they are assigned
      const userId = req.userId.toString();
      const assignedToId = complaint.assignedTo?._id?.toString() || complaint.assignedTo?.toString();
      const assignedTeachersIds = complaint.assignedTeachers?.map(t => 
        t._id?.toString() || t.toString()
      ) || [];
      
      if (assignedToId !== userId && !assignedTeachersIds.includes(userId)) {
        return res.status(403).json({ message: 'You are not assigned to this complaint' });
      }
    }

    complaint.status = status;
    
    if (status === 'Resolved' && resolution) {
      complaint.resolution = {
        description: resolution || 'Complaint resolved',
        resolvedAt: new Date(),
        resolvedBy: req.userId
      };
    }

    await complaint.save();

    // Create notification for student
    const studentNotification = new Notification({
      user: complaint.user,
      complaint: complaint._id,
      type: 'status_update',
      title: 'Status Update',
      message: `Your complaint "${complaint.title}" has been marked as ${status}.`
    });
    await studentNotification.save();

    res.json({ message: 'Status updated successfully' });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Failed to update status' });
  }
});

// Assign complaint to staff
router.put('/complaints/:id/assign', auth, teacherAuth, async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.assignedTo = assignedTo;
    await complaint.save();

    // Create notification for assigned staff
    if (assignedTo) {
      const notification = new Notification({
        user: assignedTo,
        complaint: complaint._id,
        type: 'assignment',
        title: 'New Assignment',
        message: `You have been assigned to complaint "${complaint.title}"`
      });
      await notification.save();
    }

    res.json({ message: 'Complaint assigned successfully' });
  } catch (error) {
    console.error('Assign complaint error:', error);
    res.status(500).json({ message: 'Failed to assign complaint' });
  }
});

// Get analytics dashboard data
router.get('/analytics', auth, adminAuth, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Basic statistics
    const totalComplaints = await Complaint.countDocuments();
    const resolvedComplaints = await Complaint.countDocuments({ status: 'Resolved' });
    const pendingComplaints = await Complaint.countDocuments({ status: 'Pending' });
    const inProgressComplaints = await Complaint.countDocuments({ status: 'In Progress' });

    // Category distribution
    const categoryStats = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Priority distribution
    const priorityStats = await Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Sentiment analysis
    const sentimentStats = await Complaint.aggregate([
      { $group: { _id: '$sentiment', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Time series data
    const timeSeriesData = await Complaint.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Average resolution time
    const resolutionTimeData = await Complaint.aggregate([
      { $match: { status: 'Resolved', 'resolution.resolvedAt': { $exists: true } } },
      {
        $project: {
          resolutionTime: {
            $divide: [
              { $subtract: ['$resolution.resolvedAt', '$createdAt'] },
              1000 * 60 * 60 * 24 // Convert to days
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgResolutionTime: { $avg: '$resolutionTime' }
        }
      }
    ]);

    res.json({
      overview: {
        totalComplaints,
        resolvedComplaints,
        pendingComplaints,
        inProgressComplaints,
        resolutionRate: totalComplaints > 0 ? (resolvedComplaints / totalComplaints * 100).toFixed(1) : 0,
        avgResolutionTime: resolutionTimeData[0]?.avgResolutionTime?.toFixed(1) || 0
      },
      categoryStats,
      priorityStats,
      sentimentStats,
      timeSeriesData
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
});

// Get user-specific complaint statistics
router.get('/stats', auth, async (req, res) => {
  try {
    let filter = {};
    
    // Students see only their own complaints
    if (req.userRole === 'student') {
      filter = { user: req.userId };
    }
    // Teachers see only complaints assigned to them
    else if (req.userRole === 'teacher') {
      filter = {
        $or: [
          { assignedTo: req.userId },
          { assignedTeachers: req.userId }
        ]
      };
    }
    // Management sees all complaints
    // (filter remains empty for management)

    const totalComplaints = await Complaint.countDocuments(filter);
    const pendingComplaints = await Complaint.countDocuments({ ...filter, status: 'Pending' });
    const resolvedComplaints = await Complaint.countDocuments({ ...filter, status: 'Resolved' });
    const inProgressComplaints = await Complaint.countDocuments({ ...filter, status: 'In Progress' });

    res.json({
      totalComplaints,
      pendingComplaints,
      resolvedComplaints,
      inProgressComplaints
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Failed to fetch statistics' });
  }
});

// Get AI insights (teachers and management can access)
router.get('/ai-insights', auth, teacherAuth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    let filter = {};
    
    // Teachers see insights only for their assigned complaints
    if (req.userRole === 'teacher') {
      filter = {
        $or: [
          { assignedTo: req.userId },
          { assignedTeachers: req.userId }
        ]
      };
    }
    // Management sees all complaints
    
    const complaints = await Complaint.find(filter)
      .limit(parseInt(limit))
      .select('category sentiment description');

    // Generate insights with error handling
    const insights = await aiService.generateInsights(complaints);

    res.json(insights);
  } catch (error) {
    console.error('AI insights error:', error.message);
    // Return default insights instead of error to prevent frontend crashes
    res.json({
      keyIssues: ['Service delays', 'Communication gaps', 'Technical issues'],
      urgencyFactors: ['Customer frustration', 'Business impact'],
      suggestions: ['Improve response times', 'Enhance communication', 'Technical training']
    });
  }
});

// Get staff members (for admin/management)
router.get('/staff', auth, adminAuth, async (req, res) => {
  try {
    const staff = await User.find({ role: { $in: ['teacher', 'management'] } })
      .select('name email role department isActive')
      .sort({ name: 1 });

    res.json(staff);
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ message: 'Failed to fetch staff' });
  }
});

// Get teachers list (for students to assign complaints)
router.get('/teachers', auth, async (req, res) => {
  try {
    // Get all teachers regardless of isActive status
    const teachers = await User.find({ role: 'teacher' })
      .select('name email department teacherId _id')
      .sort({ name: 1 });

    // Format the response to include id field
    const formattedTeachers = teachers.map(teacher => ({
      _id: teacher._id,
      id: teacher._id.toString(),
      name: teacher.name,
      email: teacher.email,
      department: teacher.department || '',
      teacherId: teacher.teacherId || ''
    }));

    res.json(formattedTeachers);
  } catch (error) {
    console.error('Get teachers error:', error);
    res.status(500).json({ message: 'Failed to fetch teachers' });
  }
});

// Create staff user
router.post('/staff', auth, adminAuth, async (req, res) => {
  try {
    const { name, email, password, phone, role, department, teacherId } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = new User({
      name,
      email,
      password,
      phone,
      role: role || 'teacher',
      department,
      teacherId
    });

    await user.save();

    res.status(201).json({
      message: 'Staff member created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        teacherId: user.teacherId
      }
    });
  } catch (error) {
    console.error('Create staff error:', error);
    res.status(500).json({ message: 'Failed to create staff member' });
  }
});

module.exports = router;

