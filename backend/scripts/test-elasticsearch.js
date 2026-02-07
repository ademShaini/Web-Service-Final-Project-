const indexService = require('../src/services/indexService');
const elasticsearch = require('../src/config/elasticsearch');
const db = require('../src/config/database');

async function test() {
  console.log('\n=== Connecting to Elasticsearch ===\n');
  
  const connected = await elasticsearch.connect();
  if (!connected) {
    console.error('Cannot connect to Elasticsearch. Make sure it\'s running.');
    await db.pool.end();
    process.exit(1);
  }
  
  console.log('=== ELASTICSEARCH DATABASE INDEXING ===\n');
  
  try {
    await indexService.createIndex();
    await indexService.indexAllProducts();
    console.log('Database indexed\n');
    
    console.log('=== ADVANCED QUERY EXAMPLES ===\n');
    
    // 1. Full-text search
    const q1 = await indexService.searchProducts('Nike');
    console.log(`1. Full-text search: "Nike" - Found ${q1.length} products`);
    if (q1.length > 0) {
      console.log(`   ${q1.slice(0, 3).map(p => p.name).join(', ')}${q1.length > 3 ? '...' : ''}\n`);
    } else {
      console.log('   No results\n');
    }
    
    // 2. Price range search
    const q2 = await indexService.advancedSearch({ 
      range: { price: { gte: 30, lte: 100 } } 
    });
    console.log(`2. Price range: $30-$100 - Found ${q2.length} products`);
    if (q2.length > 0) {
      console.log(`   ${q2.slice(0, 3).map(p => `${p.name} ($${p.price})`).join(', ')}${q2.length > 3 ? '...' : ''}\n`);
    } else {
      console.log('   No results\n');
    }
    
    // 3. Boolean query - active products with price > $50
    const q3 = await indexService.advancedSearch({
      bool: { 
        filter: [
          { term: { is_active: true } }, 
          { range: { price: { gte: 50 } } }
        ] 
      }
    });
    console.log(`3. Boolean: Active + price > $50 - Found ${q3.length} products`);
    if (q3.length > 0) {
      console.log(`   ${q3.slice(0, 3).map(p => p.name).join(', ')}${q3.length > 3 ? '...' : ''}\n`);
    } else {
      console.log('   No results\n');
    }
    
    // 4. Fuzzy search for typos
    const q4 = await indexService.advancedSearch({ 
      fuzzy: { 
        name: { 
          value: 'Nke', 
          fuzziness: 'AUTO' 
        } 
      } 
    });
    console.log(`4. Fuzzy search: "Nke" (typo) - Found ${q4.length} products`);
    if (q4.length > 0) {
      console.log(`   ${q4.slice(0, 3).map(p => p.name).join(', ')}${q4.length > 3 ? '...' : ''}\n`);
    } else {
      console.log('   No results\n');
    }
    
    // 5. Aggregation by brand
    console.log('5. Aggregation: Products per brand');
    const brands = await indexService.aggregateByField('brand_name');
    if (brands.length > 0) {
      brands.slice(0, 5).forEach(b => console.log(`   - ${b.key}: ${b.doc_count} products`));
      if (brands.length > 5) console.log(`   ... and ${brands.length - 5} more brands`);
    } else {
      console.log('   No brands found');
    }
    
    // 6. Price statistics
    const stats = await indexService.getPriceStats();
    if (stats) {
      console.log(`\n6. Price stats:`);
      console.log(`   Min: $${stats.min}`);
      console.log(`   Max: $${stats.max}`);
      console.log(`   Avg: $${stats.avg.toFixed(2)}`);
      console.log(`   Count: ${stats.count}`);
    }
    
    console.log('\nAll tests completed!\n');
    
  } catch (error) {
    console.error('Test failed:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
    process.exit(0);
  }
}

test().catch(async (error) => {
  console.error('Fatal error:', error);
  await db.pool.end();
  process.exit(1);
});