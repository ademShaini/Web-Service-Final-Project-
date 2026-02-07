const bcrypt = require("bcryptjs");
const db = require("../config/database");
const { NotFoundError, BadRequestError } = require('../utils/errors');
const catchAsync = require('../utils/catchAsync');

exports.getAllUsers = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const result = await db.query(
    `SELECT u.id, u.username, u.email, r.name as role, u.is_active, u.created_at
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     ORDER BY u.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  const countResult = await db.query("SELECT COUNT(*) FROM users");
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: result.rows,
    pagination: {
      total: totalCount,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(totalCount / limit),
    },
  });
});

exports.getAllRoles = catchAsync(async (req, res, next) => {
  const result = await db.query("SELECT * FROM roles ORDER BY id");

  res.json({
    success: true,
    data: result.rows,
  });
});

exports.getUserById = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT u.id, u.username, u.email, r.name as role, u.is_active, u.created_at, u.updated_at
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  res.json({
    success: true,
    data: result.rows[0],
  });
});

exports.createUser = catchAsync(async (req, res, next) => {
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

  res.status(201).json({
    success: true,
    message: "User created successfully",
    data: {
      ...result.rows[0],
      role: role || "simple_user",
    },
  });
});

exports.updateUser = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { username, email, role } = req.body;

  const checkUser = await db.query("SELECT id FROM users WHERE id = $1", [
    id,
  ]);
  if (checkUser.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  if (username || email) {
    const duplicateCheck = await db.query(
      "SELECT id FROM users WHERE (username = $1 OR email = $2) AND id != $3",
      [username || "", email || "", id]
    );
    if (duplicateCheck.rows.length > 0) {
      return next(new BadRequestError("Username or email already in use by another user"));
    }
  }

  const updates = [];
  const values = [];
  let paramCounter = 1;

  if (username !== undefined) {
    updates.push(`username = $${paramCounter}`);
    values.push(username);
    paramCounter++;
  }
  if (email !== undefined) {
    updates.push(`email = $${paramCounter}`);
    values.push(email);
    paramCounter++;
  }
  if (role !== undefined) {
    const roleQuery = await db.query("SELECT id FROM roles WHERE name = $1", [
      role,
    ]);
    if (roleQuery.rows.length === 0) {
      return next(new BadRequestError("Invalid role"));
    }
    updates.push(`role_id = $${paramCounter}`);
    values.push(roleQuery.rows[0].id);
    paramCounter++;
  }

  updates.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(id);

  const query = `
    UPDATE users 
    SET ${updates.join(", ")} 
    WHERE id = $${paramCounter} 
    RETURNING id, username, email, created_at, updated_at
  `;
  const result = await db.query(query, values);

  const userWithRole = await db.query(
    `SELECT u.*, r.name as role 
     FROM users u 
     LEFT JOIN roles r ON u.role_id = r.id 
     WHERE u.id = $1`,
    [id]
  );

  res.json({
    success: true,
    message: "User updated successfully",
    data: {
      id: userWithRole.rows[0].id,
      username: userWithRole.rows[0].username,
      email: userWithRole.rows[0].email,
      role: userWithRole.rows[0].role,
      is_active: userWithRole.rows[0].is_active,
      created_at: userWithRole.rows[0].created_at,
      updated_at: userWithRole.rows[0].updated_at,
    },
  });
});

exports.resetUserPassword = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { new_password } = req.body;

  const checkUser = await db.query("SELECT id FROM users WHERE id = $1", [
    id,
  ]);
  if (checkUser.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(new_password, salt);

  await db.query(
    "UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
    [hashedPassword, id]
  );

  res.json({
    success: true,
    message: "User password reset successfully",
  });
});

exports.toggleUserStatus = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return next(new BadRequestError("Cannot deactivate your own account"));
  }

  const result = await db.query(
    `UPDATE users 
     SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP 
     WHERE id = $1 
     RETURNING id, username, email, is_active`,
    [id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  const user = result.rows[0];
  res.json({
    success: true,
    message: `User ${
      user.is_active ? "activated" : "deactivated"
    } successfully`,
    data: user,
  });
});

exports.deleteUser = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return next(new BadRequestError("Cannot delete your own account"));
  }

  const result = await db.query(
    "DELETE FROM users WHERE id = $1 RETURNING id",
    [id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("User not found"));
  }

  res.json({
    success: true,
    message: "User deleted successfully",
  });
});