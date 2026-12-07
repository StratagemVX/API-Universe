export function getOpenApiSpec(baseUrl: string = 'http://localhost:4000') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'API Universe Educational Backend',
      version: '1.0.0',
      description: 'Live interactive REST, GraphQL, gRPC/Connect, Webhook, and Real-Time educational backend.',
    },
    servers: [{ url: baseUrl, description: 'Local Educational Sandbox' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Product: {
          type: 'object',
          required: ['id', 'name', 'category', 'price', 'stock'],
          properties: {
            id: { type: 'integer' },
            name: { type: 'string', minLength: 1, maxLength: 120 },
            category: { type: 'string' },
            price: { type: 'number', exclusiveMinimum: 0 },
            stock: { type: 'integer', minimum: 0 },
            version: { type: 'integer' },
          },
        },
        ProblemDetails: {
          type: 'object',
          required: ['type', 'title', 'status', 'detail'],
          properties: {
            type: { type: 'string', format: 'uri' },
            title: { type: 'string' },
            status: { type: 'integer' },
            detail: { type: 'string' },
            instance: { type: 'string' },
          },
        },
      },
    },
    paths: {
      '/api/health': { get: { summary: 'Liveness health check', responses: { '200': { description: 'Healthy' } } } },
      '/api/ready': { get: { summary: 'Readiness probe (DB connectivity)', responses: { '200': { description: 'Ready' } } } },
      '/api/v1/products': {
        get: { summary: 'List products with filtering, sorting, pagination, and field selection', responses: { '200': { description: 'Product list' } } },
        post: { summary: 'Create a product', responses: { '201': { description: 'Created' }, '400': { description: 'Validation error (RFC 9457)' } } },
      },
      '/api/v1/products/{id}': {
        get: { summary: 'Get single product (supports ETag & Accept: application/xml)', responses: { '200': { description: 'Product' }, '304': { description: 'Not Modified' }, '404': { description: 'Not Found' } } },
        put: { summary: 'Replace product completely', responses: { '200': { description: 'Replaced' }, '400': { description: 'Missing required fields' } } },
        patch: { summary: 'Partially update product (JSON Merge Patch or JSON Patch + If-Match)', responses: { '200': { description: 'Updated' }, '412': { description: 'Precondition Failed' } } },
        delete: { summary: 'Delete product', responses: { '204': { description: 'Deleted' } } },
      },
      '/api/v1/orders': {
        get: { summary: 'List orders', responses: { '200': { description: 'Orders' } } },
        post: { summary: 'Create transactional order (supports Idempotency-Key)', responses: { '201': { description: 'Order created' }, '409': { description: 'Insufficient stock or key conflict' } } },
      },
      '/api/v1/auth/login': { post: { summary: 'Authenticate and issue JWT + refresh token', responses: { '200': { description: 'Tokens' }, '401': { description: 'Invalid credentials' } } } },
      '/api/v1/auth/refresh': { post: { summary: 'Rotate refresh token', responses: { '200': { description: 'New token pair' }, '401': { description: 'Invalid/reused token' } } } },
      '/api/v1/users/me': { get: { summary: 'Get authenticated profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Profile' }, '401': { description: 'Unauthorized' } } } },
      '/api/v1/jobs': { post: { summary: 'Enqueue async background job (202 Accepted)', responses: { '202': { description: 'Queued' } } } },
      '/graphql': { post: { summary: 'GraphQL endpoint (queries & mutations)', responses: { '200': { description: 'GraphQL response' } } } },
    },
  };
}

export function getAsyncApiSpec() {
  return {
    asyncapi: '3.0.0',
    info: {
      title: 'API Universe Event-Driven Channels',
      version: '1.0.0',
      description: 'WebSocket, SSE, Kafka-style event log, and Webhook event contracts.',
    },
    channels: {
      'orders.events': {
        address: 'orders',
        messages: {
          OrderCreated: { payload: { type: 'object', properties: { orderId: { type: 'integer' }, productId: { type: 'integer' }, quantity: { type: 'integer' } } } },
          OrderShipped: { payload: { type: 'object', properties: { orderId: { type: 'integer' }, carrier: { type: 'string' } } } },
        },
      },
      'chat.messages': {
        address: '/ws',
        messages: {
          ChatMessage: { payload: { type: 'object', properties: { room: { type: 'string' }, sender: { type: 'string' }, text: { type: 'string' } } } },
        },
      },
    },
  };
}

export const INVENTORY_PROTO = `syntax = "proto3";
package inventory;

service InventoryService {
  rpc GetStock (StockRequest) returns (StockResponse);
  rpc WatchStock (StockRequest) returns (stream StockUpdate);
}

message StockRequest {
  int32 product_id = 1;
}

message StockResponse {
  int32 product_id = 1;
  string name = 2;
  int32 stock = 3;
}

message StockUpdate {
  int32 product_id = 1;
  int32 stock = 2;
  string timestamp = 3;
}`;
