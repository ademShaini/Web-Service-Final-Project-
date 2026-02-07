const indexService = require('../services/indexService');
const catchAsync = require('../utils/catchAsync');

exports.elasticSearch = catchAsync(async (req, res) => {
  const { q, category, brand, min_price, max_price } = req.query;

  let searchBody = {
    bool: {
      must: [],
      filter: []
    }
  };

  if (q) {
    searchBody.bool.must.push({
      multi_match: {
        query: q,
        fields: ['name^3', 'description^2', 'category_name', 'brand_name'],
        fuzziness: 'AUTO'
      }
    });
  }

  if (category) {
    searchBody.bool.filter.push({ term: { 'category_name.keyword': category } });
  }

  if (brand) {
    searchBody.bool.filter.push({ term: { 'brand_name.keyword': brand } });
  }

  if (min_price || max_price) {
    const priceFilter = { range: { price: {} } };
    if (min_price) priceFilter.range.price.gte = parseFloat(min_price);
    if (max_price) priceFilter.range.price.lte = parseFloat(max_price);
    searchBody.bool.filter.push(priceFilter);
  }

  const results = await indexService.advancedSearch(searchBody);

  res.json({
    success: true,
    count: results.length,
    data: results
  });
});

exports.aggregateByCategory = catchAsync(async (req, res) => {
  const aggs = await indexService.aggregateByField('category_name.keyword');
  
  res.json({
    success: true,
    data: aggs
  });
});

exports.priceStats = catchAsync(async (req, res) => {
  const stats = await indexService.getPriceStats();
  
  res.json({
    success: true,
    data: stats
  });
});