const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Web Store API Documentation',
      version: '1.0.0',
      description: 'Comprehensive REST API documentation for the Web Store application with clothing products, orders, clients, and discounts management.',
      contact: {
        name: 'API Support',
        email: 'support@webstore.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'API Version 1 (Recommended)',
      },
      {
        url: 'http://localhost:3000/api',
        description: 'Legacy API - Unversioned (Deprecated - Use v1 instead)',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer <token>',
        },
      },
      schemas: {
        Product: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'Nike Sportswear' },
            description: { type: 'string', example: 'High-quality sportswear' },
            price: { type: 'number', format: 'float', example: 130.00 },
            quantity: { type: 'integer', example: 50 },
            category_id: { type: 'integer', example: 7 },
            brand_id: { type: 'integer', example: 1 },
            gender_id: { type: 'integer', example: 1 },
            color_id: { type: 'integer', example: 4 },
            size_id: { type: 'integer', example: 3 },
            image_url: { type: 'string', example: 'https://example.com/image.jpg' },
            is_active: { type: 'boolean', example: true },
            category_name: { type: 'string', example: 'Sportswear' },
            brand_name: { type: 'string', example: 'Nike' },
            gender_name: { type: 'string', example: 'Men' },
            color_name: { type: 'string', example: 'Black' },
            size_name: { type: 'string', example: 'M' },
            current_quantity: { type: 'integer', example: 45 },
            has_discount: { type: 'boolean', example: false },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            client_id: { type: 'integer', example: 5 },
            order_number: { type: 'string', example: 'ORD-1234567890-123' },
            order_date: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'], example: 'pending' },
            total_amount: { type: 'number', format: 'float', example: 250.00 },
            shipping_address: { type: 'string', example: '123 Main St, City, Country' },
            notes: { type: 'string', example: 'Please deliver between 9-5' },
            first_name: { type: 'string', example: 'John' },
            last_name: { type: 'string', example: 'Doe' },
            client_email: { type: 'string', example: 'john@example.com' },
            created_by_username: { type: 'string', example: 'admin' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        Client: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            first_name: { type: 'string', example: 'John' },
            last_name: { type: 'string', example: 'Doe' },
            email: { type: 'string', example: 'john@example.com' },
            phone: { type: 'string', example: '+1234567890' },
            address: { type: 'string', example: '123 Main St' },
            city: { type: 'string', example: 'New York' },
            postal_code: { type: 'string', example: '10001' },
            country: { type: 'string', example: 'USA' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            username: { type: 'string', example: 'admin' },
            email: { type: 'string', example: 'admin@example.com' },
            role: { type: 'string', enum: ['admin', 'advanced_user', 'simple_user'], example: 'admin' },
            is_active: { type: 'boolean', example: true },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Discount: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            product_id: { type: 'integer', example: 10 },
            discount_percentage: { type: 'number', format: 'float', example: 20.00 },
            discount_amount: { type: 'number', format: 'float', example: null },
            start_date: { type: 'string', format: 'date-time' },
            end_date: { type: 'string', format: 'date-time' },
            is_active: { type: 'boolean', example: true },
            product_name: { type: 'string', example: 'Nike T-Shirt' },
            created_by_username: { type: 'string', example: 'admin' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error message' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 100 },
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 10 },
            totalPages: { type: 'integer', example: 10 },
          },
        },
      },
    },
    tags: [
      { name: 'Authentication', description: 'User authentication and authorization endpoints' },
      { name: 'Products', description: 'Product management and search operations' },
      { name: 'Orders', description: 'Order processing and management' },
      { name: 'Clients', description: 'Client/customer management' },
      { name: 'Discounts', description: 'Discount management and application' },
      { name: 'Users', description: 'User management (Admin only)' },
      { name: 'Reference Data', description: 'Categories, Brands, Colors, Sizes, Genders' },
      { name: 'Reports', description: 'Sales and inventory reports' },
    ],
  },
  apis: ['./src/routes/*.js'], 
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;