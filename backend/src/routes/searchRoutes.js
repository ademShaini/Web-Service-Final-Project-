const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');

router.get('/elastic', searchController.elasticSearch);
router.get('/categories', searchController.aggregateByCategory);
router.get('/price-stats', searchController.priceStats);

module.exports = router;