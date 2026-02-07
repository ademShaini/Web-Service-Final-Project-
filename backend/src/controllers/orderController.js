const db = require("../config/database");
const { NotFoundError, BadRequestError } = require('../utils/errors');
const catchAsync = require('../utils/catchAsync');

exports.getAllOrders = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  const offset = (page - 1) * limit;

  let queryText = `
    SELECT o.*, 
           c.first_name, 
           c.last_name, 
           c.email as client_email,
           u.username as created_by_username
    FROM orders o
    LEFT JOIN clients c ON o.client_id = c.id
    LEFT JOIN users u ON o.created_by = u.id
  `;

  const queryParams = [];
  if (status) {
    queryText += " WHERE o.status = $1";
    queryParams.push(status);
  }

  queryText +=
    " ORDER BY o.order_date DESC LIMIT $" +
    (queryParams.length + 1) +
    " OFFSET $" +
    (queryParams.length + 2);
  queryParams.push(limit, offset);

  const result = await db.query(queryText, queryParams);

  let countQuery = "SELECT COUNT(*) FROM orders";
  if (status) {
    countQuery += " WHERE status = $1";
    const countResult = await db.query(countQuery, [status]);
    var totalCount = parseInt(countResult.rows[0].count);
  } else {
    const countResult = await db.query(countQuery);
    var totalCount = parseInt(countResult.rows[0].count);
  }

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

exports.searchOrders = catchAsync(async (req, res, next) => {
  const {
    start_date,
    end_date,
    status,
    client_name,
    client_email,
    min_amount,
    max_amount,
    product_name,
    product_id,
    order_number,
    page = 1,
    limit = 10,
  } = req.query;

  const offset = (page - 1) * limit;
  const queryParams = [];
  let paramCounter = 1;

  let queryText = `
    SELECT DISTINCT o.*, 
           c.first_name, 
           c.last_name, 
           c.email as client_email,
           u.username as created_by_username
    FROM orders o
    LEFT JOIN clients c ON o.client_id = c.id
    LEFT JOIN users u ON o.created_by = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE 1=1
  `;

  if (start_date) {
    queryText += ` AND DATE(o.order_date) >= $${paramCounter}`;
    queryParams.push(start_date);
    paramCounter++;
  }

  if (end_date) {
    queryText += ` AND DATE(o.order_date) <= $${paramCounter}`;
    queryParams.push(end_date);
    paramCounter++;
  }

  if (status) {
    queryText += ` AND o.status = $${paramCounter}`;
    queryParams.push(status);
    paramCounter++;
  }

  if (client_name) {
    queryText += ` AND (c.first_name ILIKE $${paramCounter} OR c.last_name ILIKE $${paramCounter})`;
    queryParams.push(`%${client_name}%`);
    paramCounter++;
  }

  if (client_email) {
    queryText += ` AND c.email ILIKE $${paramCounter}`;
    queryParams.push(`%${client_email}%`);
    paramCounter++;
  }

  if (min_amount) {
    queryText += ` AND o.total_amount >= $${paramCounter}`;
    queryParams.push(parseFloat(min_amount));
    paramCounter++;
  }

  if (max_amount) {
    queryText += ` AND o.total_amount <= $${paramCounter}`;
    queryParams.push(parseFloat(max_amount));
    paramCounter++;
  }

  if (product_name) {
    queryText += ` AND p.name ILIKE $${paramCounter}`;
    queryParams.push(`%${product_name}%`);
    paramCounter++;
  }

  if (product_id) {
    queryText += ` AND p.id = $${paramCounter}`;
    queryParams.push(parseInt(product_id));
    paramCounter++;
  }

  if (order_number) {
    queryText += ` AND o.order_number ILIKE $${paramCounter}`;
    queryParams.push(`%${order_number}%`);
    paramCounter++;
  }

  queryText += ` ORDER BY o.order_date DESC LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
  queryParams.push(limit, offset);

  const result = await db.query(queryText, queryParams);

  const countParams = [];
  let countParamCounter = 1;

  let countQuery = `
    SELECT COUNT(DISTINCT o.id) 
    FROM orders o
    LEFT JOIN clients c ON o.client_id = c.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE 1=1
  `;

  if (start_date) {
    countQuery += ` AND DATE(o.order_date) >= $${countParamCounter}`;
    countParams.push(start_date);
    countParamCounter++;
  }

  if (end_date) {
    countQuery += ` AND DATE(o.order_date) <= $${countParamCounter}`;
    countParams.push(end_date);
    countParamCounter++;
  }

  if (status) {
    countQuery += ` AND o.status = $${countParamCounter}`;
    countParams.push(status);
    countParamCounter++;
  }

  if (client_name) {
    countQuery += ` AND (c.first_name ILIKE $${countParamCounter} OR c.last_name ILIKE $${countParamCounter})`;
    countParams.push(`%${client_name}%`);
    countParamCounter++;
  }

  if (client_email) {
    countQuery += ` AND c.email ILIKE $${countParamCounter}`;
    countParams.push(`%${client_email}%`);
    countParamCounter++;
  }

  if (min_amount) {
    countQuery += ` AND o.total_amount >= $${countParamCounter}`;
    countParams.push(parseFloat(min_amount));
    countParamCounter++;
  }

  if (max_amount) {
    countQuery += ` AND o.total_amount <= $${countParamCounter}`;
    countParams.push(parseFloat(max_amount));
    countParamCounter++;
  }

  if (product_name) {
    countQuery += ` AND p.name ILIKE $${countParamCounter}`;
    countParams.push(`%${product_name}%`);
    countParamCounter++;
  }

  if (product_id) {
    countQuery += ` AND p.id = $${countParamCounter}`;
    countParams.push(parseInt(product_id));
    countParamCounter++;
  }

  if (order_number) {
    countQuery += ` AND o.order_number ILIKE $${countParamCounter}`;
    countParams.push(`%${order_number}%`);
    countParamCounter++;
  }

  const countResult = await db.query(countQuery, countParams);
  const totalCount = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: result.rows,
    filters: {
      start_date,
      end_date,
      status,
      client_name,
      client_email,
      min_amount,
      max_amount,
      product_name,
      product_id,
      order_number,
    },
    pagination: {
      total: totalCount,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(totalCount / limit),
    },
  });
});

exports.getOrderById = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const orderResult = await db.query(
    `SELECT o.*, 
            c.first_name, 
            c.last_name, 
            c.email as client_email,
            c.phone,
            u.username as created_by_username
     FROM orders o
     LEFT JOIN clients c ON o.client_id = c.id
     LEFT JOIN users u ON o.created_by = u.id
     WHERE o.id = $1`,
    [id]
  );

  if (orderResult.rows.length === 0) {
    return next(new NotFoundError("Order not found"));
  }

  const itemsResult = await db.query(
    `SELECT oi.*, 
            p.name as product_name,
            p.image_url as product_image
     FROM order_items oi
     LEFT JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = $1`,
    [id]
  );

  const order = orderResult.rows[0];
  order.items = itemsResult.rows;

  res.json({
    success: true,
    data: order,
  });
});

exports.getOrdersByClient = catchAsync(async (req, res, next) => {
  const { clientId } = req.params;
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const result = await db.query(
    `SELECT o.*, 
            c.first_name, 
            c.last_name
     FROM orders o
     LEFT JOIN clients c ON o.client_id = c.id
     WHERE o.client_id = $1
     ORDER BY o.order_date DESC
     LIMIT $2 OFFSET $3`,
    [clientId, limit, offset]
  );

  const countResult = await db.query(
    "SELECT COUNT(*) FROM orders WHERE client_id = $1",
    [clientId]
  );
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

exports.createOrder = async (req, res, next) => {
  const client = await db.pool.connect();

  try {
    const { client_id, items, shipping_address, notes } = req.body;

    await client.query("BEGIN");

    const clientCheck = await client.query(
      "SELECT id FROM clients WHERE id = $1",
      [client_id]
    );
    if (clientCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return next(new NotFoundError("Client not found"));
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const productResult = await client.query(
        `SELECT p.id, p.name, p.price, p.quantity,
                (p.quantity - COALESCE((
                    SELECT SUM(oi.quantity) 
                    FROM order_items oi
                    JOIN orders o ON oi.order_id = o.id
                    WHERE oi.product_id = p.id 
                    AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                ), 0)) as current_quantity,
                d.discount_percentage,
                d.discount_amount
         FROM products p
         LEFT JOIN discounts d ON p.id = d.product_id 
             AND d.is_active = true 
             AND CURRENT_TIMESTAMP BETWEEN d.start_date AND d.end_date
         WHERE p.id = $1 AND p.is_active = true`,
        [item.product_id]
      );

      if (productResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return next(new NotFoundError(`Product with ID ${item.product_id} not found or inactive`));
      }

      const product = productResult.rows[0];

      if (product.current_quantity < item.quantity) {
        await client.query("ROLLBACK");
        return next(new BadRequestError(
          `Insufficient stock for product: ${product.name}. Available: ${product.current_quantity}, Requested: ${item.quantity}`
        ));
      }

      let unitPrice = parseFloat(product.price);
      let discountApplied = 0;

      if (product.discount_amount) {
        discountApplied = parseFloat(product.discount_amount);
        unitPrice = unitPrice - discountApplied;
      } else if (product.discount_percentage) {
        discountApplied =
          unitPrice * (parseFloat(product.discount_percentage) / 100);
        unitPrice = unitPrice - discountApplied;
      }

      const subtotal = unitPrice * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: parseFloat(product.price),
        discount_applied: discountApplied,
        subtotal: subtotal,
      });
    }

    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const orderResult = await client.query(
      `INSERT INTO orders 
       (client_id, order_number, order_date, status, total_amount, shipping_address, notes, created_by)
       VALUES ($1, $2, CURRENT_TIMESTAMP, 'pending', $3, $4, $5, $6)
       RETURNING *`,
      [
        client_id,
        orderNumber,
        totalAmount,
        shipping_address,
        notes,
        req.user.id,
      ]
    );

    const order = orderResult.rows[0];

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items 
         (order_id, product_id, quantity, unit_price, discount_applied, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          item.product_id,
          item.quantity,
          item.unit_price,
          item.discount_applied,
          item.subtotal,
        ]
      );
    }

    await client.query("COMMIT");

    const completeOrder = await db.query(
      `SELECT o.*, 
              c.first_name, 
              c.last_name, 
              c.email as client_email
       FROM orders o
       LEFT JOIN clients c ON o.client_id = c.id
       WHERE o.id = $1`,
      [order.id]
    );

    const itemsResult = await db.query(
      `SELECT oi.*, 
              p.name as product_name
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = $1`,
      [order.id]
    );

    const finalOrder = completeOrder.rows[0];
    finalOrder.items = itemsResult.rows;

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: finalOrder,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
};

exports.updateOrderStatus = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  const result = await db.query(
    `UPDATE orders 
     SET status = $1, updated_at = CURRENT_TIMESTAMP 
     WHERE id = $2 
     RETURNING *`,
    [status, id]
  );

  if (result.rows.length === 0) {
    return next(new NotFoundError("Order not found"));
  }

  res.json({
    success: true,
    message: "Order status updated successfully",
    data: result.rows[0],
  });
});

exports.cancelOrder = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const orderCheck = await db.query(
    "SELECT status FROM orders WHERE id = $1",
    [id]
  );

  if (orderCheck.rows.length === 0) {
    return next(new NotFoundError("Order not found"));
  }

  const currentStatus = orderCheck.rows[0].status;
  if (["shipped", "delivered", "cancelled"].includes(currentStatus)) {
    return next(new BadRequestError(`Cannot cancel order with status: ${currentStatus}`));
  }

  const result = await db.query(
    `UPDATE orders 
     SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP 
     WHERE id = $1 
     RETURNING *`,
    [id]
  );

  res.json({
    success: true,
    message: "Order cancelled successfully",
    data: result.rows[0],
  });
});