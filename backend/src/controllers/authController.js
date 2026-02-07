const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/database");
const { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError } = require('../utils/errors');
const catchAsync = require('../utils/catchAsync');

exports.register = catchAsync(async (req, res, next) => {
  const { username, email, password, role } = req.body;

  const existingUser = await db.query(
    "SELECT id FROM users WHERE email = $1 OR username = $2",
    [email, username]
  );

  if (existingUser.rows.length > 0) {
    return next(new BadRequestError("User with this email or username already exists"));
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const roleQuery = await db.query("SELECT id FROM roles WHERE name = $1", [
    role || "simple_user",
  ]);

  if (roleQuery.rows.length === 0) {
    return next(new BadRequestError("Invalid role"));
  }

  const roleId = roleQuery.rows[0].id;

  const result = await db.query(
    `INSERT INTO users (username, email, password_hash, role_id, is_active)
     VALUES ($1, $2, $3, $4, true)
     RETURNING id, username, email, created_at`,
    [username, email, hashedPassword, roleId]
  );

  const newUser = result.rows[0];

  const token = jwt.sign(
    { userId: newUser.id, username: newUser.username, email: newUser.email },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: {
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: role || "simple_user",
      },
      token,
    },
  });
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const result = await db.query(
    `SELECT u.id, u.username, u.email, u.password_hash, u.is_active, r.name as role
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.email = $1`,
    [email]
  );

  if (result.rows.length === 0) {
    return next(new UnauthorizedError("Invalid email or password"));
  }

  const user = result.rows[0];

  if (!user.is_active) {
    return next(new ForbiddenError("Account is deactivated. Please contact administrator."));
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return next(new UnauthorizedError("Invalid email or password"));
  }

  const token = jwt.sign(
    {
      userId: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );

  res.json({
    success: true,
    message: "Login successful",
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token,
    },
  });
});

exports.getProfile = catchAsync(async (req, res, next) => {
  const result = await db.query(
    `SELECT u.id, u.username, u.email, r.name as role, u.is_active, u.created_at
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.id = $1`,
    [req.user.id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  res.json({
    success: true,
    data: result.rows[0],
  });
});

exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const result = await db.query(
    "SELECT password_hash FROM users WHERE id = $1",
    [req.user.id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  const isMatch = await bcrypt.compare(
    currentPassword,
    result.rows[0].password_hash
  );
  if (!isMatch) {
    return next(new UnauthorizedError("Current password is incorrect"));
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  await db.query(
    "UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
    [hashedPassword, req.user.id]
  );

  res.json({
    success: true,
    message: "Password changed successfully",
  });
});