const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ message: 'Token is not valid' });
    }

    req.userId = user._id;
    req.userRole = user.role;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const adminAuth = (req, res, next) => {
  if (req.userRole !== 'management') {
    return res.status(403).json({ message: 'Access denied. Management role required.' });
  }
  next();
};

const teacherAuth = (req, res, next) => {
  if (!['management', 'teacher'].includes(req.userRole)) {
    return res.status(403).json({ message: 'Access denied. Teacher or management role required.' });
  }
  next();
};

module.exports = { auth, adminAuth, teacherAuth };

