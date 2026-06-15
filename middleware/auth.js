const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET missing');
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded.role) {
        return new ApiResponse(false, 'Not authorized, token missing role payload', null, 401).send(res);
      }
      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return new ApiResponse(false, 'Not authorized, user not found', null, 401).send(res);
      }
      return next();
    } catch (error) {
      console.error('[AUTH] Token verification failed:', error.message);
      return new ApiResponse(false, 'Not authorized, token validation failed', null, 401).send(res);
    }
  }

  if (!token) {
    return new ApiResponse(false, 'Not authorized, no token provided', null, 401).send(res);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user ? req.user.role : 'Unknown';
    const isAllowed = roles.includes(userRole) || 
                      (userRole === 'superadmin' && roles.includes('super-admin')) || 
                      (userRole === 'super-admin' && roles.includes('superadmin'));
                      
    if (!req.user || !isAllowed) {
      return new ApiResponse(false, `User role ${userRole} is not authorized to access this route`, null, 403).send(res);
    }
    next();
  };
};

module.exports = { protect, authorize };
