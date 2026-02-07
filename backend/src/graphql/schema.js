const { gql } = require('graphql-tag');
const commonTypeDefs = require('./modules/common/schema');
const productTypeDefs = require('./modules/product/schema');

module.exports = [commonTypeDefs, productTypeDefs];

const typeDefs = gql`
  # ===============================================
  # SCHEMA EVOLUTION DEMONSTRATION
  # Old fields marked @deprecated for backward compatibility
  # New improved fields added alongside
  # ===============================================

  type Category {
    id: ID!
    name: String!
  }

  type Brand {
    id: ID!
    name: String!
  }

  type Gender {
    id: ID!
    name: String!
  }

  type Color {
    id: ID!
    name: String!
    hex_code: String
  }

  type Size {
    id: ID!
    name: String!
  }

  enum ProductStatus {
    ACTIVE
    INACTIVE
    DISCONTINUED
  }

  type Discount {
    id: ID!
    discount_percentage: Float
    discount_amount: Float
    start_date: String!
    end_date: String!
  }

  type Product {
    id: ID!
    name: String!
    description: String
    price: Float!
    quantity: Int!
    category_id: Int
    brand_id: Int
    gender_id: Int
    color_id: Int
    size_id: Int
    image_url: String
    created_at: String!
    updated_at: String!
    
    # ⚠️ DEPRECATED FIELDS - kept for backward compatibility
    is_active: Boolean! @deprecated(reason: "Use 'status' field instead. Will be removed in v2.0")
    category_name: String @deprecated(reason: "Use 'category' object instead for richer data")
    brand_name: String @deprecated(reason: "Use 'brand' object instead for richer data")
    gender_name: String @deprecated(reason: "Use 'gender' object instead for richer data")
    color_name: String @deprecated(reason: "Use 'color' object instead for richer data")
    size_name: String @deprecated(reason: "Use 'size' object instead for richer data")
    
    # ✨ NEW EVOLVED FIELDS - recommended for new clients
    status: ProductStatus!
    category: Category
    brand: Brand
    gender: Gender
    color: Color
    size: Size
    
    # Stock and discount info
    current_quantity: Int
    has_discount: Boolean
    discount_id: Int
    discount_percentage: Float @deprecated(reason: "Use 'discount' object instead")
    discount_amount: Float @deprecated(reason: "Use 'discount' object instead")
    discounted_price: Float
    discount: Discount
  }

  type ProductSearchResult {
    success: Boolean!
    data: [Product!]!
    filters: SearchFilters
    pagination: Pagination!
  }

  type SearchFilters {
    gender: String
    category: String
    brand: String
    color: String
    size: String
    price_min: Float
    price_max: Float
    availability: String
    search: String
  }

  type Pagination {
    total: Int!
    page: Int!
    limit: Int!
    totalPages: Int!
  }

  type ProductResponse {
    success: Boolean!
    message: String
    data: Product
  }

  type DeleteResponse {
    success: Boolean!
    message: String!
  }

  input ProductInput {
    name: String!
    description: String
    price: Float!
    quantity: Int!
    category_id: Int
    brand_id: Int
    gender_id: Int
    color_id: Int
    size_id: Int
    image_url: String
  }

  input ProductUpdateInput {
    name: String
    description: String
    price: Float
    quantity: Int
    category_id: Int
    brand_id: Int
    gender_id: Int
    color_id: Int
    size_id: Int
    image_url: String
    is_active: Boolean @deprecated(reason: "Use 'status' instead")
    status: ProductStatus
  }

  input SearchProductsInput {
    gender: String
    category: String
    brand: String
    color: String
    size: String
    price_min: Float
    price_max: Float
    availability: String
    search: String
    page: Int
    limit: Int
  }

  type Query {
    # Get single product
    getProduct(id: ID!): ProductResponse!
    
    # Get all products with pagination
    getAllProducts(page: Int, limit: Int, is_active: Boolean): ProductSearchResult!
    
    # Advanced search
    searchProducts(input: SearchProductsInput): ProductSearchResult!
    
    # Get product quantity
    getProductQuantity(id: ID!): ProductQuantityResponse!
  }

  type ProductQuantityResponse {
    success: Boolean!
    data: ProductQuantity
  }

  type ProductQuantity {
    product_id: ID!
    name: String!
    initial_quantity: Int!
    sold_quantity: Int!
    current_quantity: Int!
  }

  type Mutation {
    # Create product
    createProduct(input: ProductInput!): ProductResponse!
    
    # Update product
    updateProduct(id: ID!, input: ProductUpdateInput!): ProductResponse!
    
    # Update product stock
    updateProductStock(id: ID!, quantity: Int!): ProductResponse!
    
    # Delete product
    deleteProduct(id: ID!): DeleteResponse!
  }

  type Subscription {
    # Real-time product updates
    productUpdated: Product!
    
    # Stock level alerts
    lowStockAlert(threshold: Int): Product!
  }
`;

module.exports = typeDefs;