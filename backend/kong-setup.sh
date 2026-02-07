#!/bin/bash

echo "Configuring Kong API Gateway..."
echo "=================================="

# Wait for Kong to be fully ready
echo "Waiting for Kong to start..."
sleep 20

# Check Kong health
until $(curl --output /dev/null --silent --head --fail http://localhost:8001); do
    printf '.'
    sleep 2
done
echo ""
echo "Kong is ready!"

# ============= CREATE SERVICE =============
echo ""
echo "Creating webstore-backend service..."
curl -i -X POST http://localhost:8001/services \
  --data name=webstore-backend \
  --data url=http://backend:3000

echo ""
echo "Service created!"

# ============= CREATE ROUTES =============
echo ""
echo "Creating routes..."

echo "  - API v1 route..."
curl -s -X POST http://localhost:8001/services/webstore-backend/routes \
  --data 'paths[]=/api/v1' \
  --data name=api-v1-route \
  --data strip_path=false > /dev/null

echo "  - API legacy route..."
curl -s -X POST http://localhost:8001/services/webstore-backend/routes \
  --data 'paths[]=/api' \
  --data name=api-legacy-route \
  --data strip_path=false > /dev/null

echo "  - GraphQL route..."
curl -s -X POST http://localhost:8001/services/webstore-backend/routes \
  --data 'paths[]=/graphql' \
  --data name=graphql-route \
  --data strip_path=false > /dev/null

echo "  - Swagger docs route..."
curl -s -X POST http://localhost:8001/services/webstore-backend/routes \
  --data 'paths[]=/api-docs' \
  --data name=swagger-route \
  --data strip_path=false > /dev/null

echo ""
echo "Routes created!"

# ============= ENABLE PLUGINS =============
echo ""
echo "Enabling plugins..."

echo "  - Rate limiting..."
curl -s -X POST http://localhost:8001/services/webstore-backend/plugins \
  --data name=rate-limiting \
  --data config.minute=100 \
  --data config.hour=1000 \
  --data config.policy=local > /dev/null

echo "  - CORS..."
curl -s -X POST http://localhost:8001/services/webstore-backend/plugins \
  --data name=cors \
  --data config.origins=* \
  --data config.methods=GET,POST,PUT,DELETE,PATCH,OPTIONS \
  --data config.headers=Accept,Authorization,Content-Type \
  --data config.credentials=true \
  --data config.max_age=3600 > /dev/null

echo "  - Prometheus metrics..."
curl -s -X POST http://localhost:8001/plugins \
  --data name=prometheus > /dev/null

echo ""
echo "Plugins enabled!"

# ============= VERIFICATION =============
echo ""
echo "Configuration Summary:"
echo ""

SERVICES=$(curl -s http://localhost:8001/services | grep -o '"name":"[^"]*"' | wc -l)
ROUTES=$(curl -s http://localhost:8001/routes | grep -o '"name":"[^"]*"' | wc -l)
PLUGINS=$(curl -s http://localhost:8001/plugins | grep -o '"name":"[^"]*"' | wc -l)

echo "   Services: $SERVICES"
echo "   Routes: $ROUTES"
echo "   Plugins: $PLUGINS"

echo ""
echo "=================================="
echo "Kong configuration complete!"
echo ""
echo "Access Points:"
echo "   Kong API Gateway: http://localhost:8000"
echo "   Kong Admin API:   http://localhost:8001"
echo ""
echo "Test with:"
echo "   curl http://localhost:8000/api/v1/products"
echo ""