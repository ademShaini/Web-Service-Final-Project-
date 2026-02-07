const { gql } = require('graphql-tag');

const commonTypeDefs = gql`
  type Pagination {
    total: Int!
    page: Int!
    limit: Int!
    totalPages: Int!
  }

  type DeleteResponse {
    success: Boolean!
    message: String!
  }

  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }

  type Subscription {
    _empty: String
  }
`;

module.exports = commonTypeDefs;