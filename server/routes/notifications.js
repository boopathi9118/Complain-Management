const express = require('express');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Initialize email transporter (only if credentials are provided)
let emailTransporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  emailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
}

// Initialize Twilio client (only if credentials are provided)
let twilioClient = null;
if (process.env.TWILIO_SID && process.env.TWILIO_TOKEN) {
  twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
}

// Get user notifications
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, isRead } = req.query;
    const filter = { user: req.userId };
    
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const notifications = await Notification.find(filter)
      .populate('complaint', 'title status')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Notification.countDocuments(filter);

    res.json({
      notifications,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.user.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    notification.isRead = true;
    await notification.save();

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ message: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.userId, isRead: false },
      { isRead: true }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ message: 'Failed to mark all notifications as read' });
  }
});

// Send email notification
router.post('/send-email', auth, async (req, res) => {
  try {
    if (!emailTransporter) {
      return res.status(400).json({ message: 'Email service not configured. Please add email credentials to .env file.' });
    }

    const { notificationId } = req.body;
    const notification = await Notification.findById(notificationId)
      .populate('user', 'name email')
      .populate('complaint', 'title');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.user._id.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: notification.user.email,
      subject: notification.title,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">${notification.title}</h2>
          <p style="color: #666; line-height: 1.6;">${notification.message}</p>
          ${notification.complaint ? `
            <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Complaint Details:</h3>
              <p><strong>Title:</strong> ${notification.complaint.title}</p>
              <p><strong>Status:</strong> ${notification.complaint.status}</p>
            </div>
          ` : ''}
          <p style="color: #999; font-size: 12px; margin-top: 30px;">
            This is an automated notification from the Complaint Management System.
          </p>
        </div>
      `
    };

    await emailTransporter.sendMail(mailOptions);

    notification.sentVia.email.sent = true;
    notification.sentVia.email.sentAt = new Date();
    await notification.save();

    res.json({ message: 'Email sent successfully' });
  } catch (error) {
    console.error('Send email error:', error);
    res.status(500).json({ message: 'Failed to send email' });
  }
});

// Send SMS notification
router.post('/send-sms', auth, async (req, res) => {
  try {
    if (!twilioClient) {
      return res.status(400).json({ message: 'SMS service not configured. Please add Twilio credentials to .env file.' });
    }

    const { notificationId } = req.body;
    const notification = await Notification.findById(notificationId)
      .populate('user', 'name phone')
      .populate('complaint', 'title');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.user._id.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!notification.user.phone) {
      return res.status(400).json({ message: 'Phone number not available' });
    }

    const message = await twilioClient.messages.create({
      body: `${notification.title}: ${notification.message}`,
      from: process.env.TWILIO_PHONE,
      to: notification.user.phone
    });

    notification.sentVia.sms.sent = true;
    notification.sentVia.sms.sentAt = new Date();
    await notification.save();

    res.json({ message: 'SMS sent successfully', messageId: message.sid });
  } catch (error) {
    console.error('Send SMS error:', error);
    res.status(500).json({ message: 'Failed to send SMS' });
  }
});

// Get notification preferences
router.get('/preferences', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('email phone notificationPreferences');
    
    res.json({
      email: !!user.email,
      phone: !!user.phone,
      preferences: user.notificationPreferences || {
        email: true,
        sms: false,
        inApp: true
      }
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ message: 'Failed to fetch preferences' });
  }
});

// Update notification preferences
router.put('/preferences', auth, async (req, res) => {
  try {
    const { preferences } = req.body;
    
    await User.findByIdAndUpdate(req.userId, {
      notificationPreferences: preferences
    });

    res.json({ message: 'Preferences updated successfully' });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ message: 'Failed to update preferences' });
  }
});

module.exports = router;
