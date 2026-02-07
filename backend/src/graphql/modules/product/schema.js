const { gql } = require('graphql-tag');

const productTypeDefs = gql`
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
    
    # Deprecated fields
    is_active: Boolean! @deprecated(reason: "Use 'status' field instead")
    category_name: String @deprecated(reason: "Use 'category' object instead")
    brand_name: String @deprecated(reason: "Use 'brand' object instead")
    gender_name: String @deprecated(reason: "Use 'gender' object instead")
    color_name: String @deprecated(reason: "Use 'color' object instead")
    size_name: String @deprecated(reason: "Use 'size' object instead")
    
    # New evolved fields
    status: ProductStatus!
    category: Category
    brand: Brand
    gender: Gender
    color: Color
    size: Size
    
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

  type ProductResponse {
    success: Boolean!
    message: String
    data: Product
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

  extend type Query {
    getProduct(id: ID!): ProductResponse!
    getAllProducts(page: Int, limit: Int, is_active: Boolean): ProductSearchResult!
    searchProducts(input: SearchProductsInput): ProductSearchResult!
    getProductQuantity(id: ID!): ProductQuantityResponse!
  }

  extend type Mutation {
    createProduct(input: ProductInput!): ProductResponse!
    updateProduct(id: ID!, input: ProductUpdateInput!): ProductResponse!
    updateProductStock(id: ID!, quantity: Int!): ProductResponse!
    deleteProduct(id: ID!): DeleteResponse!
  }

  extend type Subscription {
    productUpdated: Product!
    lowStockAlert(threshold: Int): Product!
  }
`;

module.exports = productTypeDefs;