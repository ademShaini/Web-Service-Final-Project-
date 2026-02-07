const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const orderController = require('../controllers/orderController');
const { authenticateToken, isAdminOrAdvanced } = require('../middleware/auth');
const validate = require('../middleware/validate');

const hateoasMiddleware = require('../middleware/hateoas');
router.use(hateoasMiddleware('orders'));

const createOrderValidation = [
    body('client_id').isInt().withMessage('Invalid client ID'),
    body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
    body('items.*.product_id').isInt().withMessage('Invalid product ID'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('shipping_address').notEmpty().withMessage('Shipping address is required'),
    body('notes').optional().trim()
];

const updateStatusValidation = [
    param('id').isInt().withMessage('Invalid order ID'),
    body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])
        .withMessage('Invalid order status')
];

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders with pagination and optional status filter
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, processing, shipped, delivered, cancelled]
 *         description: Filter by order status
 *     responses:
 *       200:
 *         description: List of orders with pagination
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin or Advanced User only
 */
router.get('/', authenticateToken, isAdminOrAdvanced, orderController.getAllOrders);

/**
 * @swagger
 * /api/orders/search:
 *   get:
 *     summary: Advanced order search with multiple filters
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter orders from this date (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter orders until this date (YYYY-MM-DD)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, processing, shipped, delivered, cancelled]
 *         description: Filter by order status
 *       - in: query
 *         name: client_name
 *         schema:
 *           type: string
 *         description: Search by client first or last name
 *       - in: query
 *         name: client_email
 *         schema:
 *           type: string
 *         description: Search by client email
 *       - in: query
 *         name: min_amount
 *         schema:
 *           type: number
 *         description: Minimum order amount
 *       - in: query
 *         name: max_amount
 *         schema:
 *           type: number
 *         description: Maximum order amount
 *       - in: query
 *         name: product_name
 *         schema:
 *           type: string
 *         description: Filter by product name in order items
 *       - in: query
 *         name: product_id
 *         schema:
 *           type: integer
 *         description: Filter by product ID in order items
 *       - in: query
 *         name: order_number
 *         schema:
 *           type: string
 *         description: Search by order number
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Filtered orders with pagination
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 filters:
 *                   type: object
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/search', authenticateToken, orderController.searchOrders);

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order by ID with all items
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order details with items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/Order'
 *                     - type: object
 *                       properties:
 *                         items:
 *                           type: array
 *                           items:
 *                             type: object
 *       404:
 *         description: Order not found
 */
router.get('/:id', authenticateToken, param('id').isInt(), validate, orderController.getOrderById);

/**
 * @swagger
 * /api/orders/client/{clientId}:
 *   get:
 *     summary: Get all orders for a specific client
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: clientId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Client ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of client orders
 */
router.get('/client/:clientId', authenticateToken, param('clientId').isInt(), validate, orderController.getOrdersByClient);

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order with automatic stock validation
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - client_id
 *               - items
 *               - shipping_address
 *             properties:
 *               client_id:
 *                 type: integer
 *                 example: 5
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required:
 *                     - product_id
 *                     - quantity
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                       example: 10
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                       example: 2
 *               shipping_address:
 *                 type: string
 *                 example: 123 Main St, City, Country
 *               notes:
 *                 type: string
 *                 example: Please deliver between 9-5
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Insufficient stock or validation error
 *       404:
 *         description: Client or product not found
 */
router.post('/', authenticateToken, createOrderValidation, validate, orderController.createOrder);

/**
 * @swagger
 * /api/orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, confirmed, processing, shipped, delivered, cancelled]
 *                 example: confirmed
 *     responses:
 *       200:
 *         description: Order status updated
 *       403:
 *         description: Forbidden - Admin or Advanced User only
 *       404:
 *         description: Order not found
 */
router.patch('/:id/status', authenticateToken, isAdminOrAdvanced, updateStatusValidation, validate, orderController.updateOrderStatus);

/**
 * @swagger
 * /api/orders/{id}/cancel:
 *   patch:
 *     summary: Cancel an order (if not shipped/delivered)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *       400:
 *         description: Cannot cancel order with current status
 *       404:
 *         description: Order not found
 */
router.patch('/:id/cancel', authenticateToken, param('id').isInt(), validate, orderController.cancelOrder);

module.exports = router;