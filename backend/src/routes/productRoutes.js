const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const productController = require('../controllers/productController');
const { authenticateToken, isAdmin, isAdminOrAdvanced } = require('../middleware/auth');
const validate = require('../middleware/validate');
const hateoasMiddleware = require('../middleware/hateoas');
router.use(hateoasMiddleware('products'));
const cache = require('../middleware/cache');

const createProductValidation = [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('description').optional().trim(),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
    body('category_id').optional().isInt().withMessage('Invalid category ID'),
    body('brand_id').optional().isInt().withMessage('Invalid brand ID'),
    body('gender_id').optional().isInt().withMessage('Invalid gender ID'),
    body('color_id').optional().isInt().withMessage('Invalid color ID'),
    body('size_id').optional().isInt().withMessage('Invalid size ID'),
    body('image_url').optional().trim()
];

const updateProductValidation = [
    param('id').isInt().withMessage('Invalid product ID'),
    body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
    body('description').optional().trim(),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
    body('category_id').optional().isInt().withMessage('Invalid category ID'),
    body('brand_id').optional().isInt().withMessage('Invalid brand ID'),
    body('gender_id').optional().isInt().withMessage('Invalid gender ID'),
    body('color_id').optional().isInt().withMessage('Invalid color ID'),
    body('size_id').optional().isInt().withMessage('Invalid size ID'),
    body('image_url').optional().trim(),
    body('is_active').optional().isBoolean().withMessage('is_active must be a boolean')
];

const updateStockValidation = [
    param('id').isInt().withMessage('Invalid product ID'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer')
];

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products with pagination
 *     tags: [Products]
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
 *         name: is_active
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of products with pagination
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
 *                     $ref: '#/components/schemas/Product'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/',cache(300), productController.getAllProducts);

/**
 * @swagger
 * /api/products/search:
 *   get:
 *     summary: Advanced product search with multiple filters
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *         description: Filter by gender (Men, Women, Children, Unisex)
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name
 *       - in: query
 *         name: brand
 *         schema:
 *           type: string
 *         description: Filter by brand name
 *       - in: query
 *         name: color
 *         schema:
 *           type: string
 *         description: Filter by color name
 *       - in: query
 *         name: size
 *         schema:
 *           type: string
 *         description: Filter by size (XS, S, M, L, XL, XXL)
 *       - in: query
 *         name: price_min
 *         schema:
 *           type: number
 *         description: Minimum price
 *       - in: query
 *         name: price_max
 *         schema:
 *           type: number
 *         description: Maximum price
 *       - in: query
 *         name: availability
 *         schema:
 *           type: string
 *           enum: [in_stock, out_of_stock]
 *         description: Filter by stock availability
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in product name and description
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
 *         description: Filtered products with pagination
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
 *                     $ref: '#/components/schemas/Product'
 *                 filters:
 *                   type: object
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/search',cache(300), productController.searchProducts);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get product by ID with discount information
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Product'
 *       404:
 *         description: Product not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id',cache(300), productController.getProductById);

/**
 * @swagger
 * /api/products/{id}/quantity:
 *   get:
 *     summary: Get real-time product quantity (initial - sold = current)
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product quantity information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                     name:
 *                       type: string
 *                     initial_quantity:
 *                       type: integer
 *                     sold_quantity:
 *                       type: integer
 *                     current_quantity:
 *                       type: integer
 */
router.get('/:id/quantity',cache(300), productController.getProductQuantity);

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a new product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *               - quantity
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               quantity:
 *                 type: integer
 *               category_id:
 *                 type: integer
 *               brand_id:
 *                 type: integer
 *               gender_id:
 *                 type: integer
 *               color_id:
 *                 type: integer
 *               size_id:
 *                 type: integer
 *               image_url:
 *                 type: string
 *     responses:
 *       201:
 *         description: Product created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized - JWT token required
 *       400:
 *         description: Validation error
 */
router.post('/', authenticateToken, createProductValidation, validate, productController.createProduct);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update product
 *     tags: [Products]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               quantity:
 *                 type: integer
 *               category_id:
 *                 type: integer
 *               brand_id:
 *                 type: integer
 *               gender_id:
 *                 type: integer
 *               color_id:
 *                 type: integer
 *               size_id:
 *                 type: integer
 *               image_url:
 *                 type: string
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 */
router.put('/:id', authenticateToken, updateProductValidation, validate, productController.updateProduct);

/**
 * @swagger
 * /api/products/{id}/stock:
 *   patch:
 *     summary: Update product stock quantity
 *     tags: [Products]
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
 *               - quantity
 *             properties:
 *               quantity:
 *                 type: integer
 *                 minimum: 0
 *     responses:
 *       200:
 *         description: Stock updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin or Advanced User only
 */
router.patch('/:id/stock', authenticateToken, isAdminOrAdvanced, updateStockValidation, validate, productController.updateProductStock);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Delete product (Admin only)
 *     tags: [Products]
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
 *         description: Product deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin only
 *       404:
 *         description: Product not found
 */
router.delete('/:id', authenticateToken, isAdmin, param('id').isInt().withMessage('Invalid product ID'), validate, productController.deleteProduct);

module.exports = router;