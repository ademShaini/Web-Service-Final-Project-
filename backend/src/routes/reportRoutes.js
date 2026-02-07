const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticateToken, isAdminOrAdvanced } = require('../middleware/auth');
const { heavyLimiter } = require('../middleware/rateLimiter');
const cache = require('../middleware/cache');

/**
 * @swagger
 * /api/reports/earnings/daily:
 *   get:
 *     summary: Get daily earnings report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format (defaults to today)
 *     responses:
 *       200:
 *         description: Daily earnings data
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
 *                     date:
 *                       type: string
 *                     total_orders:
 *                       type: integer
 *                     total_earnings:
 *                       type: number
 *       403:
 *         description: Forbidden - Admin or Advanced User only
 */
router.get('/earnings/daily', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getDailyEarnings);

/**
 * @swagger
 * /api/reports/earnings/monthly:
 *   get:
 *     summary: Get monthly earnings report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month (1-12)
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Year (defaults to current year)
 *     responses:
 *       200:
 *         description: Monthly earnings data
 */
router.get('/earnings/monthly', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getMonthlyEarnings);

/**
 * @swagger
 * /api/reports/earnings/range:
 *   get:
 *     summary: Get earnings report for date range
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: End date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Earnings data for date range with daily breakdown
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
 *                     start_date:
 *                       type: string
 *                     end_date:
 *                       type: string
 *                     daily_breakdown:
 *                       type: array
 *                       items:
 *                         type: object
 *                     summary:
 *                       type: object
 *       400:
 *         description: Missing required parameters
 */
router.get('/earnings/range', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getEarningsByDateRange);

/**
 * @swagger
 * /api/reports/products/top-selling:
 *   get:
 *     summary: Get top-selling products
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of top products to return
 *     responses:
 *       200:
 *         description: List of top-selling products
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
 *                     type: object
 *                     properties:
 *                       product_id:
 *                         type: integer
 *                       product_name:
 *                         type: string
 *                       total_sold:
 *                         type: integer
 *                       total_revenue:
 *                         type: number
 */
router.get('/products/top-selling', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getTopSellingProducts);

/**
 * @swagger
 * /api/reports/sales/category:
 *   get:
 *     summary: Get sales breakdown by category
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sales data grouped by category
 */
router.get('/sales/category', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getSalesByCategory);

/**
 * @swagger
 * /api/reports/sales/brand:
 *   get:
 *     summary: Get sales breakdown by brand
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sales data grouped by brand
 */
router.get('/sales/brand', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getSalesByBrand);

/**
 * @swagger
 * /api/reports/products/low-stock:
 *   get:
 *     summary: Get products with low stock
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: threshold
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Stock threshold
 *     responses:
 *       200:
 *         description: Products below stock threshold
 */
router.get('/products/low-stock', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getLowStockProducts);

/**
 * @swagger
 * /api/reports/revenue/summary:
 *   get:
 *     summary: Get comprehensive revenue summary (today, month, year, all-time)
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Complete revenue summary with order status breakdown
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
 *                     today:
 *                       type: object
 *                     this_month:
 *                       type: object
 *                     this_year:
 *                       type: object
 *                     all_time:
 *                       type: object
 *                     order_status_breakdown:
 *                       type: array
 */
router.get('/revenue/summary', authenticateToken, isAdminOrAdvanced, heavyLimiter, cache(600), reportController.getRevenueSummary);

module.exports = router;