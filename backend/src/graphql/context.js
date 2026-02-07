const jwt = require('jsonwebtoken');
const db = require('../config/database');

const getUser = async (token) => {
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const userResult = await db.query(
      `SELECT u.id, u.username, u.email, r.name as role, u.is_active
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [decoded.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].is_active) {
      return null;
    }

    return userResult.rows[0];
  } catch (error) {
    return null;
  }
};

const context = async ({ req }) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '');
  
  const user = await getUser(token);
  
  return { user };
};

module.exports = context;