/**
 * HATEOAS Middleware - Adds hypermedia links to responses
 * Supports both versioned (/api/v1) and legacy (/api) endpoints
 */

const addHateoasLinks = (resource, resourceType, id, baseUrl) => {
  const links = {
    self: { href: `${baseUrl}/${resourceType}/${id}`, method: 'GET' },
  };

  switch (resourceType) {
    case 'products':
      links.update = { href: `${baseUrl}/${resourceType}/${id}`, method: 'PUT', description: 'Update this product' };
      links.delete = { href: `${baseUrl}/${resourceType}/${id}`, method: 'DELETE', description: 'Delete this product (Admin only)' };
      links.updateStock = { href: `${baseUrl}/${resourceType}/${id}/stock`, method: 'PATCH', description: 'Update product stock' };
      links.quantity = { href: `${baseUrl}/${resourceType}/${id}/quantity`, method: 'GET', description: 'Get real-time quantity' };
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET', description: 'Get all products' };
      links.search = { href: `${baseUrl}/${resourceType}/search`, method: 'GET', description: 'Advanced product search' };
      
      if (resource.category_id) {
        links.category = { href: `${baseUrl}/reference/categories/${resource.category_id}`, method: 'GET' };
      }
      if (resource.brand_id) {
        links.brand = { href: `${baseUrl}/reference/brands/${resource.brand_id}`, method: 'GET' };
      }
      if (resource.has_discount) {
        links.discounts = { href: `${baseUrl}/discounts/product/${id}`, method: 'GET', description: 'Get product discounts' };
      }
      break;

    case 'orders':
      links.update = { href: `${baseUrl}/${resourceType}/${id}`, method: 'PUT', description: 'Update order' };
      links.updateStatus = { href: `${baseUrl}/${resourceType}/${id}/status`, method: 'PATCH', description: 'Update order status' };
      links.cancel = { href: `${baseUrl}/${resourceType}/${id}/cancel`, method: 'PATCH', description: 'Cancel order' };
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET', description: 'Get all orders' };
      links.search = { href: `${baseUrl}/${resourceType}/search`, method: 'GET', description: 'Advanced order search' };
      
      if (resource.client_id) {
        links.client = { href: `${baseUrl}/clients/${resource.client_id}`, method: 'GET', description: 'Get client details' };
        links.clientOrders = { href: `${baseUrl}/orders/client/${resource.client_id}`, method: 'GET', description: 'Get all client orders' };
      }
      break;

    case 'clients':
      links.update = { href: `${baseUrl}/${resourceType}/${id}`, method: 'PUT', description: 'Update client' };
      links.delete = { href: `${baseUrl}/${resourceType}/${id}`, method: 'DELETE', description: 'Delete client' };
      links.orders = { href: `${baseUrl}/orders/client/${id}`, method: 'GET', description: 'Get client orders' };
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET', description: 'Get all clients' };
      links.search = { href: `${baseUrl}/${resourceType}/search`, method: 'GET', description: 'Search clients' };
      break;

    case 'discounts':
      links.update = { href: `${baseUrl}/${resourceType}/${id}`, method: 'PUT', description: 'Update discount (Admin)' };
      links.deactivate = { href: `${baseUrl}/${resourceType}/${id}/deactivate`, method: 'PATCH', description: 'Deactivate discount (Admin)' };
      links.delete = { href: `${baseUrl}/${resourceType}/${id}`, method: 'DELETE', description: 'Delete discount (Admin)' };
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET', description: 'Get all discounts' };
      
      if (resource.product_id) {
        links.product = { href: `${baseUrl}/products/${resource.product_id}`, method: 'GET', description: 'Get product details' };
      }
      break;

    case 'users':
      links.update = { href: `${baseUrl}/${resourceType}/${id}`, method: 'PUT', description: 'Update user (Admin)' };
      links.resetPassword = { href: `${baseUrl}/${resourceType}/${id}/reset-password`, method: 'PATCH', description: 'Reset password (Admin)' };
      links.toggleStatus = { href: `${baseUrl}/${resourceType}/${id}/toggle-status`, method: 'PATCH', description: 'Toggle user status (Admin)' };
      links.delete = { href: `${baseUrl}/${resourceType}/${id}`, method: 'DELETE', description: 'Delete user (Admin)' };
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET', description: 'Get all users' };
      links.roles = { href: `${baseUrl}/${resourceType}/roles`, method: 'GET', description: 'Get all roles' };
      break;

    default:
      links.collection = { href: `${baseUrl}/${resourceType}`, method: 'GET' };
  }

  return links;
};

const hateoasMiddleware = (resourceType) => {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function (data) {
      // Only add HATEOAS links if response is successful and has data
      if (data && data.success && data.data) {
        // Detect if request came from versioned or legacy endpoint
        const isVersioned = req.originalUrl.includes('/api/v1/');
        const apiPath = isVersioned ? '/api/v1' : '/api';
        const baseUrl = `${req.protocol}://${req.get('host')}${apiPath}`;

        // Handle single resource
        if (data.data.id && !Array.isArray(data.data)) {
          data.data._links = addHateoasLinks(data.data, resourceType, data.data.id, baseUrl);
        }

        // Handle array of resources
        if (Array.isArray(data.data)) {
          data.data = data.data.map(item => {
            if (item.id) {
              return {
                ...item,
                _links: addHateoasLinks(item, resourceType, item.id, baseUrl),
              };
            }
            return item;
          });

          // Add collection-level links
          data._links = {
            self: { href: `${req.protocol}://${req.get('host')}${req.originalUrl}`, method: 'GET' },
            create: { href: `${baseUrl}/${resourceType}`, method: 'POST', description: 'Create new resource' },
          };

          // Add pagination links if available
          if (data.pagination) {
            const { page, totalPages } = data.pagination;
            const urlObj = new URL(`${req.protocol}://${req.get('host')}${req.originalUrl}`);
            
            if (page > 1) {
              urlObj.searchParams.set('page', page - 1);
              data._links.prev = { href: urlObj.toString(), method: 'GET', description: 'Previous page' };
              
              urlObj.searchParams.set('page', 1);
              data._links.first = { href: urlObj.toString(), method: 'GET', description: 'First page' };
            }

            if (page < totalPages) {
              urlObj.searchParams.set('page', page + 1);
              data._links.next = { href: urlObj.toString(), method: 'GET', description: 'Next page' };
              
              urlObj.searchParams.set('page', totalPages);
              data._links.last = { href: urlObj.toString(), method: 'GET', description: 'Last page' };
            }
          }
        }
      }

      return originalJson(data);
    };

    next();
  };
};

module.exports = hateoasMiddleware;