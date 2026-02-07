const { PubSub } = require('graphql-subscriptions');
const productResolvers = require('./modules/product/resolvers');

const pubsub = new PubSub();

const PRODUCT_UPDATED = 'PRODUCT_UPDATED';
const LOW_STOCK_ALERT = 'LOW_STOCK_ALERT';

const enhancedProductResolvers = {
  Query: productResolvers.Query,
  Mutation: {
    ...productResolvers.Mutation,
    createProduct: async (_, { input }, context) => {
      const result = await productResolvers.Mutation.createProduct(_, { input }, context);
      if (result.success && result.data) {
        pubsub.publish(PRODUCT_UPDATED, { productUpdated: result.data });
      }
      return result;
    },
    updateProduct: async (_, { id, input }, context) => {
      const result = await productResolvers.Mutation.updateProduct(_, { id, input }, context);
      if (result.success && result.data) {
        pubsub.publish(PRODUCT_UPDATED, { productUpdated: result.data });
        if (result.data.quantity <= 10) {
          pubsub.publish(LOW_STOCK_ALERT, { lowStockAlert: result.data });
        }
      }
      return result;
    },
    updateProductStock: async (_, { id, quantity }, context) => {
      const result = await productResolvers.Mutation.updateProductStock(_, { id, quantity }, context);
      if (result.success && result.data) {
        pubsub.publish(PRODUCT_UPDATED, { productUpdated: result.data });
        if (result.data.quantity <= 10) {
          pubsub.publish(LOW_STOCK_ALERT, { lowStockAlert: result.data });
        }
      }
      return result;
    },
  },
  Product: productResolvers.Product,
};

const resolvers = {
  Query: {
    ...enhancedProductResolvers.Query,
  },

  Mutation: {
    ...enhancedProductResolvers.Mutation,
  },

  Subscription: {
    productUpdated: {
      subscribe: () => pubsub.asyncIterator([PRODUCT_UPDATED]),
    },

    lowStockAlert: {
      subscribe: (_, { threshold = 10 }) => {
        return pubsub.asyncIterator([LOW_STOCK_ALERT]);
      },
    },
  },

  Product: enhancedProductResolvers.Product,
};

module.exports = resolvers;