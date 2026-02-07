const db = require('../../../config/database');
const { GraphQLError } = require('graphql');

const productResolvers = {
  Query: {
    getProduct: async (_, { id }, context) => {
      try {
        const result = await db.query(
          `SELECT p.*, 
                  c.name as category_name, 
                  b.name as brand_name,
                  g.name as gender_name,
                  col.name as color_name,
                  s.name as size_name,
                  (p.quantity - COALESCE((
                      SELECT SUM(oi.quantity) 
                      FROM order_items oi
                      JOIN orders o ON oi.order_id = o.id
                      WHERE oi.product_id = p.id 
                      AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                  ), 0)) as current_quantity,
                  CASE WHEN d.id IS NOT NULL THEN true ELSE false END as has_discount,
                  d.id as discount_id,
                  d.discount_percentage,
                  d.discount_amount,
                  d.start_date as discount_start_date,
                  d.end_date as discount_end_date,
                  CASE 
                      WHEN d.discount_amount IS NOT NULL THEN (p.price - d.discount_amount)
                      WHEN d.discount_percentage IS NOT NULL THEN (p.price * (1 - d.discount_percentage / 100))
                      ELSE p.price
                  END as discounted_price
           FROM products p
           LEFT JOIN categories c ON p.category_id = c.id
           LEFT JOIN brands b ON p.brand_id = b.id
           LEFT JOIN genders g ON p.gender_id = g.id
           LEFT JOIN colors col ON p.color_id = col.id
           LEFT JOIN sizes s ON p.size_id = s.id
           LEFT JOIN discounts d ON p.id = d.product_id 
               AND d.is_active = true 
               AND CURRENT_TIMESTAMP BETWEEN d.start_date AND d.end_date
           WHERE p.id = $1`,
          [id]
        );

        if (result.rows.length === 0) {
          throw new GraphQLError(`Product with ID ${id} not found`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        return {
          success: true,
          data: result.rows[0],
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to fetch product: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    getAllProducts: async (_, { page = 1, limit = 10, is_active }, context) => {
      try {
        const offset = (page - 1) * limit;

        let queryText = `
          SELECT p.*, 
                 c.name as category_name, 
                 b.name as brand_name,
                 g.name as gender_name,
                 col.name as color_name,
                 s.name as size_name,
                 (p.quantity - COALESCE((
                     SELECT SUM(oi.quantity) 
                     FROM order_items oi
                     JOIN orders o ON oi.order_id = o.id
                     WHERE oi.product_id = p.id 
                     AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                 ), 0)) as current_quantity,
                 CASE WHEN d.id IS NOT NULL THEN true ELSE false END as has_discount,
                 d.id as discount_id,
                 d.discount_percentage,
                 d.discount_amount,
                 d.start_date as discount_start_date,
                 d.end_date as discount_end_date,
                 CASE 
                     WHEN d.discount_amount IS NOT NULL THEN (p.price - d.discount_amount)
                     WHEN d.discount_percentage IS NOT NULL THEN (p.price * (1 - d.discount_percentage / 100))
                     ELSE p.price
                 END as discounted_price
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN brands b ON p.brand_id = b.id
          LEFT JOIN genders g ON p.gender_id = g.id
          LEFT JOIN colors col ON p.color_id = col.id
          LEFT JOIN sizes s ON p.size_id = s.id
          LEFT JOIN discounts d ON p.id = d.product_id 
              AND d.is_active = true 
              AND CURRENT_TIMESTAMP BETWEEN d.start_date AND d.end_date
        `;

        const queryParams = [];
        if (is_active !== undefined) {
          queryText += " WHERE p.is_active = $1";
          queryParams.push(is_active);
        }

        queryText += " ORDER BY p.created_at DESC LIMIT $" + (queryParams.length + 1) + " OFFSET $" + (queryParams.length + 2);
        queryParams.push(limit, offset);

        const result = await db.query(queryText, queryParams);

        // Get total count
        let countQuery = "SELECT COUNT(*) FROM products";
        if (is_active !== undefined) {
          countQuery += " WHERE is_active = $1";
          const countResult = await db.query(countQuery, [is_active]);
          var totalCount = parseInt(countResult.rows[0].count);
        } else {
          const countResult = await db.query(countQuery);
          var totalCount = parseInt(countResult.rows[0].count);
        }

        return {
          success: true,
          data: result.rows,
          pagination: {
            total: totalCount,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(totalCount / limit),
          },
        };
      } catch (error) {
        throw new GraphQLError(`Failed to fetch products: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    searchProducts: async (_, { input = {} }, context) => {
      try {
        const {
          gender,
          category,
          brand,
          color,
          size,
          price_min,
          price_max,
          availability,
          search,
          page = 1,
          limit = 10,
        } = input;

        const offset = (page - 1) * limit;
        const queryParams = [];
        let paramCounter = 1;

        let queryText = `
          SELECT p.*, 
                 c.name as category_name, 
                 b.name as brand_name,
                 g.name as gender_name,
                 col.name as color_name,
                 s.name as size_name,
                 (p.quantity - COALESCE((
                     SELECT SUM(oi.quantity) 
                     FROM order_items oi
                     JOIN orders o ON oi.order_id = o.id
                     WHERE oi.product_id = p.id 
                     AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                 ), 0)) as current_quantity,
                 CASE WHEN d.id IS NOT NULL THEN true ELSE false END as has_discount,
                 d.id as discount_id,
                 d.discount_percentage,
                 d.discount_amount,
                 d.start_date as discount_start_date,
                 d.end_date as discount_end_date,
                 CASE 
                     WHEN d.discount_amount IS NOT NULL THEN (p.price - d.discount_amount)
                     WHEN d.discount_percentage IS NOT NULL THEN (p.price * (1 - d.discount_percentage / 100))
                     ELSE p.price
                 END as discounted_price
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN brands b ON p.brand_id = b.id
          LEFT JOIN genders g ON p.gender_id = g.id
          LEFT JOIN colors col ON p.color_id = col.id
          LEFT JOIN sizes s ON p.size_id = s.id
          LEFT JOIN discounts d ON p.id = d.product_id 
              AND d.is_active = true 
              AND CURRENT_TIMESTAMP BETWEEN d.start_date AND d.end_date
          WHERE p.is_active = true
        `;

        if (gender) {
          queryText += ` AND g.name ILIKE $${paramCounter}`;
          queryParams.push(gender);
          paramCounter++;
        }

        if (category) {
          queryText += ` AND c.name ILIKE $${paramCounter}`;
          queryParams.push(category);
          paramCounter++;
        }

        if (brand) {
          queryText += ` AND b.name ILIKE $${paramCounter}`;
          queryParams.push(brand);
          paramCounter++;
        }

        if (color) {
          queryText += ` AND col.name ILIKE $${paramCounter}`;
          queryParams.push(color);
          paramCounter++;
        }

        if (size) {
          queryText += ` AND s.name ILIKE $${paramCounter}`;
          queryParams.push(size);
          paramCounter++;
        }

        if (price_min) {
          queryText += ` AND p.price >= $${paramCounter}`;
          queryParams.push(parseFloat(price_min));
          paramCounter++;
        }

        if (price_max) {
          queryText += ` AND p.price <= $${paramCounter}`;
          queryParams.push(parseFloat(price_max));
          paramCounter++;
        }

        if (search) {
          queryText += ` AND (p.name ILIKE $${paramCounter} OR p.description ILIKE $${paramCounter})`;
          queryParams.push(`%${search}%`);
          paramCounter++;
        }

        const finalQuery = `
          SELECT * FROM (${queryText}) as filtered_products
          ${availability ? `WHERE current_quantity ${availability === 'in_stock' ? '>' : '<='} 0` : ''}
          ORDER BY created_at DESC
          LIMIT $${paramCounter} OFFSET $${paramCounter + 1}
        `;

        queryParams.push(limit, offset);

        const result = await db.query(finalQuery, queryParams);

        // Count query
        const countParams = [];
        let countParamCounter = 1;
        let countQuery = `
          SELECT COUNT(*) FROM (
              SELECT p.id,
                     (p.quantity - COALESCE((
                         SELECT SUM(oi.quantity) 
                         FROM order_items oi
                         JOIN orders o ON oi.order_id = o.id
                         WHERE oi.product_id = p.id 
                         AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                     ), 0)) as current_quantity
              FROM products p
              LEFT JOIN categories c ON p.category_id = c.id
              LEFT JOIN brands b ON p.brand_id = b.id
              LEFT JOIN genders g ON p.gender_id = g.id
              LEFT JOIN colors col ON p.color_id = col.id
              LEFT JOIN sizes s ON p.size_id = s.id
              WHERE p.is_active = true
        `;

        if (gender) {
          countQuery += ` AND g.name ILIKE $${countParamCounter}`;
          countParams.push(gender);
          countParamCounter++;
        }
        if (category) {
          countQuery += ` AND c.name ILIKE $${countParamCounter}`;
          countParams.push(category);
          countParamCounter++;
        }
        if (brand) {
          countQuery += ` AND b.name ILIKE $${countParamCounter}`;
          countParams.push(brand);
          countParamCounter++;
        }
        if (color) {
          countQuery += ` AND col.name ILIKE $${countParamCounter}`;
          countParams.push(color);
          countParamCounter++;
        }
        if (size) {
          countQuery += ` AND s.name ILIKE $${countParamCounter}`;
          countParams.push(size);
          countParamCounter++;
        }
        if (price_min) {
          countQuery += ` AND p.price >= $${countParamCounter}`;
          countParams.push(parseFloat(price_min));
          countParamCounter++;
        }
        if (price_max) {
          countQuery += ` AND p.price <= $${countParamCounter}`;
          countParams.push(parseFloat(price_max));
          countParamCounter++;
        }
        if (search) {
          countQuery += ` AND (p.name ILIKE $${countParamCounter} OR p.description ILIKE $${countParamCounter})`;
          countParams.push(`%${search}%`);
          countParamCounter++;
        }

        countQuery += `) as filtered ${availability ? `WHERE current_quantity ${availability === 'in_stock' ? '>' : '<='} 0` : ''}`;

        const countResult = await db.query(countQuery, countParams);
        const totalCount = parseInt(countResult.rows[0].count);

        return {
          success: true,
          data: result.rows,
          filters: { gender, category, brand, color, size, price_min, price_max, availability, search },
          pagination: {
            total: totalCount,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(totalCount / limit),
          },
        };
      } catch (error) {
        throw new GraphQLError(`Failed to search products: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    getProductQuantity: async (_, { id }, context) => {
      try {
        const result = await db.query(
          `SELECT 
              p.id as product_id,
              p.name,
              p.quantity as initial_quantity,
              COALESCE(SUM(oi.quantity), 0) as sold_quantity,
              (p.quantity - COALESCE(SUM(oi.quantity), 0)) as current_quantity
           FROM products p
           LEFT JOIN order_items oi ON p.id = oi.product_id
           LEFT JOIN orders o ON oi.order_id = o.id 
               AND o.status IN ('confirmed', 'processing', 'shipped', 'delivered')
           WHERE p.id = $1
           GROUP BY p.id, p.name, p.quantity`,
          [id]
        );

        if (result.rows.length === 0) {
          throw new GraphQLError(`Product with ID ${id} not found`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        return {
          success: true,
          data: result.rows[0],
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to fetch product quantity: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },
  },

  Mutation: {
    createProduct: async (_, { input }, context) => {
      try {
        if (!context.user) {
          throw new GraphQLError('Authentication required to create products', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }

        const {
          name,
          description,
          price,
          quantity,
          category_id,
          brand_id,
          gender_id,
          color_id,
          size_id,
          image_url,
        } = input;

        if (price < 0) {
          throw new GraphQLError('Price must be a positive number', {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }

        if (quantity < 0) {
          throw new GraphQLError('Quantity must be a non-negative integer', {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }

        const result = await db.query(
          `INSERT INTO products 
           (name, description, price, quantity, category_id, brand_id, gender_id, color_id, size_id, image_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [name, description, price, quantity, category_id, brand_id, gender_id, color_id, size_id, image_url]
        );

        const product = result.rows[0];

        return {
          success: true,
          message: 'Product created successfully',
          data: product,
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to create product: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    updateProduct: async (_, { id, input }, context) => {
      try {
        if (!context.user) {
          throw new GraphQLError('Authentication required to update products', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }

        const {
          name,
          description,
          price,
          quantity,
          category_id,
          brand_id,
          gender_id,
          color_id,
          size_id,
          image_url,
          is_active,
          status,
        } = input;

        // Check if product exists
        const checkProduct = await db.query('SELECT id FROM products WHERE id = $1', [id]);
        if (checkProduct.rows.length === 0) {
          throw new GraphQLError(`Product with ID ${id} not found`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        // Validate input
        if (price !== undefined && price < 0) {
          throw new GraphQLError('Price must be a positive number', {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }

        if (quantity !== undefined && quantity < 0) {
          throw new GraphQLError('Quantity must be a non-negative integer', {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }

        // Build dynamic update query
        const updates = [];
        const values = [];
        let paramCounter = 1;

        if (name !== undefined) {
          updates.push(`name = $${paramCounter}`);
          values.push(name);
          paramCounter++;
        }
        if (description !== undefined) {
          updates.push(`description = $${paramCounter}`);
          values.push(description);
          paramCounter++;
        }
        if (price !== undefined) {
          updates.push(`price = $${paramCounter}`);
          values.push(price);
          paramCounter++;
        }
        if (quantity !== undefined) {
          updates.push(`quantity = $${paramCounter}`);
          values.push(quantity);
          paramCounter++;
        }
        if (category_id !== undefined) {
          updates.push(`category_id = $${paramCounter}`);
          values.push(category_id);
          paramCounter++;
        }
        if (brand_id !== undefined) {
          updates.push(`brand_id = $${paramCounter}`);
          values.push(brand_id);
          paramCounter++;
        }
        if (gender_id !== undefined) {
          updates.push(`gender_id = $${paramCounter}`);
          values.push(gender_id);
          paramCounter++;
        }
        if (color_id !== undefined) {
          updates.push(`color_id = $${paramCounter}`);
          values.push(color_id);
          paramCounter++;
        }
        if (size_id !== undefined) {
          updates.push(`size_id = $${paramCounter}`);
          values.push(size_id);
          paramCounter++;
        }
        if (image_url !== undefined) {
          updates.push(`image_url = $${paramCounter}`);
          values.push(image_url);
          paramCounter++;
        }
        
        // Handle both old (is_active) and new (status) fields for backward compatibility
        if (status !== undefined) {
          const isActive = status === 'ACTIVE';
          updates.push(`is_active = $${paramCounter}`);
          values.push(isActive);
          paramCounter++;
        } else if (is_active !== undefined) {
          updates.push(`is_active = $${paramCounter}`);
          values.push(is_active);
          paramCounter++;
        }

        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        values.push(id);

        const query = `UPDATE products SET ${updates.join(', ')} WHERE id = $${paramCounter} RETURNING *`;
        const result = await db.query(query, values);

        const product = result.rows[0];

        return {
          success: true,
          message: 'Product updated successfully',
          data: product,
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to update product: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    updateProductStock: async (_, { id, quantity }, context) => {
      try {
        if (!context.user) {
          throw new GraphQLError('Authentication required to update stock', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }

        if (!['admin', 'advanced_user'].includes(context.user.role)) {
          throw new GraphQLError('Insufficient permissions. Admin or Advanced User role required', {
            extensions: { code: 'FORBIDDEN' },
          });
        }

        if (quantity < 0) {
          throw new GraphQLError('Quantity must be a non-negative integer', {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }

        const result = await db.query(
          `UPDATE products 
           SET quantity = $1, updated_at = CURRENT_TIMESTAMP 
           WHERE id = $2 
           RETURNING *`,
          [quantity, id]
        );

        if (result.rows.length === 0) {
          throw new GraphQLError(`Product with ID ${id} not found`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        const product = result.rows[0];

        return {
          success: true,
          message: 'Product stock updated successfully',
          data: product,
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to update product stock: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },

    deleteProduct: async (_, { id }, context) => {
      try {
        if (!context.user) {
          throw new GraphQLError('Authentication required to delete products', {
            extensions: { code: 'UNAUTHENTICATED' },
          });
        }

        if (context.user.role !== 'admin') {
          throw new GraphQLError('Insufficient permissions. Admin role required', {
            extensions: { code: 'FORBIDDEN' },
          });
        }

        const result = await db.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);

        if (result.rows.length === 0) {
          throw new GraphQLError(`Product with ID ${id} not found`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        return {
          success: true,
          message: 'Product deleted successfully',
        };
      } catch (error) {
        if (error instanceof GraphQLError) throw error;
        throw new GraphQLError(`Failed to delete product: ${error.message}`, {
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
      }
    },
  },

  Product: {
    status: (parent) => parent.is_active ? 'ACTIVE' : 'INACTIVE',
    
    category: async (parent) => {
      if (!parent.category_id) return null;
      const result = await db.query('SELECT id, name FROM categories WHERE id = $1', [parent.category_id]);
      return result.rows[0] || null;
    },

    brand: async (parent) => {
      if (!parent.brand_id) return null;
      const result = await db.query('SELECT id, name FROM brands WHERE id = $1', [parent.brand_id]);
      return result.rows[0] || null;
    },

    gender: async (parent) => {
      if (!parent.gender_id) return null;
      const result = await db.query('SELECT id, name FROM genders WHERE id = $1', [parent.gender_id]);
      return result.rows[0] || null;
    },

    color: async (parent) => {
      if (!parent.color_id) return null;
      const result = await db.query('SELECT id, name, hex_code FROM colors WHERE id = $1', [parent.color_id]);
      return result.rows[0] || null;
    },

    size: async (parent) => {
      if (!parent.size_id) return null;
      const result = await db.query('SELECT id, name FROM sizes WHERE id = $1', [parent.size_id]);
      return result.rows[0] || null;
    },

    discount: (parent) => {
      if (!parent.has_discount || !parent.discount_id) return null;
      return {
        id: parent.discount_id,
        discount_percentage: parent.discount_percentage,
        discount_amount: parent.discount_amount,
        start_date: parent.discount_start_date,
        end_date: parent.discount_end_date,
      };
    },
  },
};

module.exports = productResolvers;