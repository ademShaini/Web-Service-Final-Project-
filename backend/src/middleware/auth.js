const jwt = require("jsonwebtoken");
const db = require("../config/database");
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return next(new UnauthorizedError('Access token required'));
    }

    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
      if (err) {
        return next(new UnauthorizedError('Invalid or expired token'));
      }

      try {
        const userResult = await db.query(
          `SELECT u.id, u.username, u.email, r.name as role, u.is_active
           FROM users u
           LEFT JOIN roles r ON u.role_id = r.id
           WHERE u.id = $1`,
          [decoded.userId]
        );

        if (userResult.rows.length === 0 || !userResult.rows[0].is_active) {
          return next(new ForbiddenError('User not found or inactive'));
        }

        req.user = userResult.rows[0];
        next();
      } catch (dbError) {
        return next(dbError);
      }
    });
  } catch (error) {
    next(error);
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('User not authenticated'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(`Access denied. Required roles: ${roles.join(", ")}`));
    }

    next();
  };
};

const isAdmin = authorizeRoles("admin");
const isAdminOrAdvanced = authorizeRoles("admin", "advanced_user");
const isAuthenticated = authenticateToken;

module.exports = {
  authenticateToken,
  authorizeRoles,
  isAdmin,
  isAdminOrAdvanced,
  isAuthenticated,
};