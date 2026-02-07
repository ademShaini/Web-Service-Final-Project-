const express = require("express");
const cors = require("cors");
const http = require('http');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const { makeExecutableSchema } = require('@graphql-tools/schema');
const { WebSocketServer } = require('ws');
const { useServer } = require('graphql-ws/lib/use/ws');
const swaggerUi = require('swagger-ui-express');
const morgan = require('morgan');
const logger = require('./src/config/logger');
const { metricsMiddleware, register } = require('./src/middleware/metrics');
const indexService = require('./src/services/indexService');
require("dotenv").config();

const typeDefs = require('./src/graphql/schema');
const resolvers = require('./src/graphql/resolvers');
const graphqlContext = require('./src/graphql/context');
const swaggerSpec = require('./src/config/swagger');
const errorHandler = require('./src/middleware/errorHandler');
const { apiLimiter } = require('./src/middleware/rateLimiter');

const app = express();
const httpServer = http.createServer(app);

// Create executable schema
const schema = makeExecutableSchema({ typeDefs, resolvers });

// WebSocket server for subscriptions
const wsServer = new WebSocketServer({
  server: httpServer,
  path: '/graphql',
});

const serverCleanup = useServer({ schema }, wsServer);

// Global middleware
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:4200",
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging with Winston + Morgan
app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

// Prometheus metrics middleware
app.use(metricsMiddleware);

// Apply rate limiting to all routes
app.use(apiLimiter);

const authRoutes = require("./src/routes/authRoutes");
const productRoutes = require("./src/routes/productRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const discountRoutes = require("./src/routes/discountRoutes");
const reportRoutes = require("./src/routes/reportRoutes");
const referenceDataRoutes = require("./src/routes/referenceDataRoutes");
const clientRoutes = require("./src/routes/clientRoutes");
const userRoutes = require("./src/routes/userRoutes");
const searchRoutes = require("./src/routes/searchRoutes");

const PORT = process.env.PORT || 3000;

// Initialize Apollo Server
const startApolloServer = async () => {
  const apolloServer = new ApolloServer({
    schema,
    introspection: true,
    plugins: [
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
    formatError: (formattedError, error) => {
      if (process.env.NODE_ENV === 'production' && formattedError.message.includes('Internal server error')) {
        return {
          message: 'An unexpected error occurred',
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        };
      }
      return {
        message: formattedError.message,
        extensions: {
          code: formattedError.extensions?.code || 'BAD_REQUEST',
          ...(process.env.NODE_ENV === 'development' && {
            stacktrace: formattedError.extensions?.stacktrace,
          }),
        },
      };
    },
  });

  await apolloServer.start();

  // Initialize Elasticsearch
  await indexService.createIndex();
  await indexService.indexAllProducts();

  // Metrics endpoint for Prometheus
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Web Store API Documentation',
  }));

  // GraphQL endpoint
  app.use('/graphql', cors(), express.json(), expressMiddleware(apolloServer, {
    context: graphqlContext,
  }));

// REST API routes - Version 1 (NEW)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/discounts", discountRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/reference", referenceDataRoutes);
app.use("/api/v1/clients", clientRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/search", searchRoutes);

  // REST API routes
  app.use("/api/auth", authRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/discounts", discountRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/reference", referenceDataRoutes);
  app.use("/api/clients", clientRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/search", searchRoutes);

  
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Web Store API",
    version: "1.0.0",
    api_versions: {
      current: "v1",
      supported: ["v1", "legacy (unversioned)"],
      deprecated: [],
    },
    performance: {
      caching: "Redis enabled",
      rate_limiting: "100 req/15min (API), 5 req/15min (Auth)",
      logging: "Winston + Morgan enabled",
      search: "Elasticsearch enabled"
    },
    documentation: {
      swagger_rest: "http://localhost:3000/api-docs",
      graphql_explorer: "http://localhost:3000/graphql",
    },
    monitoring: {
      prometheus_metrics: "http://localhost:3000/metrics",
      grafana_dashboard: "http://localhost:3001",
      kong_gateway: "http://localhost:8000",
      kong_admin: "http://localhost:8001",
    },
    endpoints: {
      versioned_v1: {
        auth: "/api/v1/auth",
        products: "/api/v1/products",
        orders: "/api/v1/orders",
        discounts: "/api/v1/discounts",
        reports: "/api/v1/reports",
        reference: "/api/v1/reference",
        clients: "/api/v1/clients",
        users: "/api/v1/users",
        search: "/api/v1/search",
      },
      legacy_unversioned: {
        auth: "/api/auth",
        products: "/api/products",
        orders: "/api/orders",
        discounts: "/api/discounts",
        reports: "/api/reports",
        reference: "/api/reference",
        clients: "/api/clients",
        users: "/api/users",
        search: "/api/search",
      },
      graphql: "/graphql",
    },
    note: "Legacy endpoints (unversioned) are supported for backward compatibility. Please migrate to /api/v1/* endpoints.",
  });
});

  // 404 handler
  app.use((req, res, next) => {
    res.status(404).json({
      success: false,
      status: 'fail',
      message: 'Endpoint not found',
      path: req.path,
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  httpServer.listen(PORT, () => {
    console.log(`\n Server is running on port ${PORT}`);
    console.log(`   API URL: http://localhost:${PORT}`);
    console.log(`   Swagger Documentation: http://localhost:${PORT}/api-docs`);
    console.log(`   GraphQL Explorer: http://localhost:${PORT}/graphql`);
    console.log(`   GraphQL Subscriptions: ws://localhost:${PORT}/graphql`);
    console.log(`\n Monitoring:`);
    console.log(`   - Prometheus Metrics: http://localhost:${PORT}/metrics`);
    console.log(`   - Grafana Dashboard: http://localhost:3001 (admin/admin123)`);
    console.log(`   - Kong Gateway: http://localhost:8000`);
    console.log(`   - Kong Admin: http://localhost:8001`);
    console.log(`\n Performance Optimizations:`);
    console.log(`   - Redis Caching: Enabled`);
    console.log(`   - Rate Limiting: 100 req/15min (API), 5 req/15min (Auth)`);
    console.log(`   - Logging: Winston + Morgan`);
    console.log(`   - Search: Elasticsearch`);
    console.log(`\n Environment: ${process.env.NODE_ENV || "development"}\n`);
  });
};

startApolloServer();

module.exports = app;