const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const refDataController = require('../controllers/referenceDataController');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

// ===== CATEGORIES =====
/**
 * @swagger
 * /api/reference/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Reference Data]
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get('/categories', refDataController.getAllCategories);

/**
 * @swagger
 * /api/reference/categories:
 *   post:
 *     summary: Create category (Admin only)
 *     tags: [Reference Data]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Category created
 */
router.post('/categories', authenticateToken, isAdmin, body('name').trim().notEmpty().withMessage('Category name is required'), validate, refDataController.createCategory);

/**
 * @swagger
 * /api/reference/categories/{id}:
 *   put:
 *     summary: Update category (Admin only)
 *     tags: [Reference Data]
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
 *     responses:
 *       200:
 *         description: Category updated
 */
router.put('/categories/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.updateCategory);

/**
 * @swagger
 * /api/reference/categories/{id}:
 *   delete:
 *     summary: Delete category (Admin only)
 *     tags: [Reference Data]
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
 *         description: Category deleted
 */
router.delete('/categories/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.deleteCategory);

// ===== BRANDS =====
/**
 * @swagger
 * /api/reference/brands:
 *   get:
 *     summary: Get all brands
 *     tags: [Reference Data]
 *     responses:
 *       200:
 *         description: List of brands
 */
router.get('/brands', refDataController.getAllBrands);

/**
 * @swagger
 * /api/reference/brands:
 *   post:
 *     summary: Create brand (Admin only)
 *     tags: [Reference Data]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Brand created
 */
router.post('/brands', authenticateToken, isAdmin, body('name').trim().notEmpty().withMessage('Brand name is required'), validate, refDataController.createBrand);

/**
 * @swagger
 * /api/reference/brands/{id}:
 *   put:
 *     summary: Update brand (Admin only)
 *     tags: [Reference Data]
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
 *         description: Brand updated
 */
router.put('/brands/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.updateBrand);

/**
 * @swagger
 * /api/reference/brands/{id}:
 *   delete:
 *     summary: Delete brand (Admin only)
 *     tags: [Reference Data]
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
 *         description: Brand deleted
 */
router.delete('/brands/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.deleteBrand);

// ===== COLORS =====
/**
 * @swagger
 * /api/reference/colors:
 *   get:
 *     summary: Get all colors
 *     tags: [Reference Data]
 *     responses:
 *       200:
 *         description: List of colors
 */
router.get('/colors', refDataController.getAllColors);

/**
 * @swagger
 * /api/reference/colors:
 *   post:
 *     summary: Create color (Admin only)
 *     tags: [Reference Data]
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
 *             properties:
 *               name:
 *                 type: string
 *               hex_code:
 *                 type: string
 *                 example: '#FF0000'
 *     responses:
 *       201:
 *         description: Color created
 */
router.post('/colors', authenticateToken, isAdmin, body('name').trim().notEmpty().withMessage('Color name is required'), validate, refDataController.createColor);

router.put('/colors/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.updateColor);
router.delete('/colors/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.deleteColor);

// ===== SIZES =====
/**
 * @swagger
 * /api/reference/sizes:
 *   get:
 *     summary: Get all sizes
 *     tags: [Reference Data]
 *     responses:
 *       200:
 *         description: List of sizes
 */
router.get('/sizes', refDataController.getAllSizes);

/**
 * @swagger
 * /api/reference/sizes:
 *   post:
 *     summary: Create size (Admin only)
 *     tags: [Reference Data]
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
 *             properties:
 *               name:
 *                 type: string
 *                 example: XL
 *               description:
 *                 type: string
 *               sort_order:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Size created
 */
router.post('/sizes', authenticateToken, isAdmin, body('name').trim().notEmpty().withMessage('Size name is required'), validate, refDataController.createSize);

router.put('/sizes/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.updateSize);
router.delete('/sizes/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.deleteSize);

// ===== GENDERS =====
/**
 * @swagger
 * /api/reference/genders:
 *   get:
 *     summary: Get all genders
 *     tags: [Reference Data]
 *     responses:
 *       200:
 *         description: List of genders
 */
router.get('/genders', refDataController.getAllGenders);

/**
 * @swagger
 * /api/reference/genders:
 *   post:
 *     summary: Create gender (Admin only)
 *     tags: [Reference Data]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Gender created
 */
router.post('/genders', authenticateToken, isAdmin, body('name').trim().notEmpty().withMessage('Gender name is required'), validate, refDataController.createGender);

router.put('/genders/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.updateGender);
router.delete('/genders/:id', authenticateToken, isAdmin, param('id').isInt(), validate, refDataController.deleteGender);

module.exports = router;