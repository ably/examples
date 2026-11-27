// GET /api/conversation?channel=<channelName>
// Returns the stored thread, which the chat loads before it joins a run in progress.
import { loadConversation } from './store';

export const GET = (request: Request): Response => {
  const channelName = new URL(request.url).searchParams.get('channel') ?? '';
  return Response.json(loadConversation(channelName));
};
