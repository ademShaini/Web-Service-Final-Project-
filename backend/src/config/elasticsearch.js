const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200'
});

const connect = async () => {
  try {
    const response = await esClient.info();
    console.log('Elasticsearch connected');
    return true;
  } catch (error) {
    console.error('Elasticsearch connection failed:', error.message);
    return false;
  }
};

module.exports = esClient;
module.exports.connect = connect;