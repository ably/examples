// Fake server
// In production the client's requests to /api go to your server. This example
// has no server, so they go to the handlers in this folder, which run in the
// browser. Every other request goes to the network.
import { cancel, POST } from './agent';
import { GET } from './conversation';

const routes: Record<string, (request: Request) => Response | Promise<Response>> = {
  'POST /api/agent': POST,
  'POST /api/agent/cancel': cancel,
  'GET /api/conversation': GET,
};

const networkFetch = window.fetch.bind(window);

window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, window.location.href);
  if (!url.pathname.startsWith('/api/')) {
    return networkFetch(input, init);
  }

  const request = new Request(url, init);
  const handler = routes[`${request.method} ${url.pathname}`];
  return handler ? handler(request) : new Response(null, { status: 404 });
};
