const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  const token = req.header('x-auth-token');
  
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'secret';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.user.id).select('name email role isAdmin');
    if (!user) {
      return res.status(401).json({ msg: 'Token user no longer exists' });
    }

    if (!user.isAdmin) {
      return res.status(403).json({ msg: 'Admin access required' });
    }

    req.user = {
      id: user.id,
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isAdmin: user.isAdmin
    };
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid', error: err.message });
  }
};
