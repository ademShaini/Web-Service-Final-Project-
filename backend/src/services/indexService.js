const esClient = require('../config/elasticsearch');
const db = require('../config/database');

const INDEX_NAME = 'products';

// Create index with mapping
async function createIndex() {
  try {
    const exists = await esClient.indices.exists({ index: INDEX_NAME });
    
    if (exists) {
      console.log(`ℹIndex ${INDEX_NAME} already exists`);
      return;
    }

    await esClient.indices.create({
      index: INDEX_NAME,
      body: {
        mappings: {
          properties: {
            id: { type: 'integer' },
            name: { type: 'text', analyzer: 'standard' },
            description: { type: 'text', analyzer: 'standard' },
            price: { type: 'float' },
            quantity: { type: 'integer' },
            category_name: { type: 'keyword' },
            brand_name: { type: 'keyword' },
            gender_name: { type: 'keyword' },
            color_name: { type: 'keyword' },
            size_name: { type: 'keyword' },
            is_active: { type: 'boolean' }
          }
        }
      }
    });

    console.log(`Index ${INDEX_NAME} created`);
  } catch (error) {
    console.error('Error creating index:', error.message);
    throw error;
  }
}

// Index all products from database
async function indexAllProducts() {
  try {
    const result = await db.query(`
      SELECT 
        p.id, p.name, p.description, p.price, p.quantity, p.is_active,
        c.name as category_name,
        b.name as brand_name,
        g.name as gender_name,
        co.name as color_name,
        s.name as size_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN genders g ON p.gender_id = g.id
      LEFT JOIN colors co ON p.color_id = co.id
      LEFT JOIN sizes s ON p.size_id = s.id
    `);

    if (result.rows.length === 0) {
      console.log('No products found in database');
      return;
    }

    const operations = result.rows.flatMap(doc => [
      { index: { _index: INDEX_NAME, _id: doc.id } },
      doc
    ]);

    const bulkResponse = await esClient.bulk({ refresh: true, operations });
    
    if (bulkResponse.errors) {
      console.error('Some documents failed to index');
      const erroredDocuments = bulkResponse.items.filter(item => item.index?.error);
      console.error(`Failed: ${erroredDocuments.length} documents`);
    } else {
      console.log(`Indexed ${result.rows.length} products successfully`);
    }
  } catch (error) {
    console.error('Error indexing products:', error.message);
    throw error;
  }
}

// Search products
async function searchProducts(query) {
  try {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        query: {
          multi_match: {
            query: query,
            fields: ['name^2', 'description', 'category_name', 'brand_name']
          }
        }
      }
    });

    return response.hits.hits.map(hit => hit._source);
  } catch (error) {
    console.error('Search error:', error.message);
    return [];
  }
}

// Advanced search
async function advancedSearch(queryBody) {
  try {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        query: queryBody,
        size: 100
      }
    });
    return response.hits.hits.map(hit => hit._source);
  } catch (error) {
    console.error('Advanced search error:', error.message);
    return [];
  }
}

// Aggregate by field
async function aggregateByField(field) {
  try {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        size: 0,
        aggs: {
          group_by: {
            terms: { field: field, size: 50 }
          }
        }
      }
    });
    return response.aggregations.group_by.buckets;
  } catch (error) {
    console.error('Aggregation error:', error.message);
    return [];
  }
}

// Get price statistics
async function getPriceStats() {
  try {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        size: 0,
        aggs: {
          price_stats: {
            stats: { field: 'price' }
          }
        }
      }
    });
    return response.aggregations.price_stats;
  } catch (error) {
    console.error('Stats error:', error.message);
    return null;
  }
}

module.exports = {
  createIndex,
  indexAllProducts,
  searchProducts,
  advancedSearch,
  aggregateByField,
  getPriceStats
};