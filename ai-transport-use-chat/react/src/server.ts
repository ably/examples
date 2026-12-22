// Fake server
// In production the chat transport POSTs the conversation to your agent's HTTP
// endpoint. This example has no server, so requests for /api/chat go to the
// POST and GET handlers in agent.ts, which run in the browser. Every other
// request goes to the network.
import { GET, POST } from './agent';

const networkFetch = window.fetch.bind(window);

window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, window.location.href);
  if (url.pathname !== '/api/chat') return networkFetch(input, init);

  const request = new Request(url, init);
  return request.method === 'POST' ? POST(request) : GET(request);
};
