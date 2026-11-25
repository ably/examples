// Start the fake server before the page sends its first request.
import './server/routes';
import { createClient } from '@ably/pubsub-device';
import type { Delivery } from '@ably/ai-transport';
import { vercelDecoder, type VercelEvent } from '@ably/ai-transport/vercel';
import type { UIMessage, UIMessageChunk } from 'ai';
import { config } from './config';
import { createMerge } from './merge';
import type { Conversation } from './server/store';

// Generate a unique channel name for this demo.
const CHANNEL_NAME = `ai:token-streaming-${crypto.randomUUID()}`;

const responseEl = document.getElementById('response-text') as HTMLDivElement;
const promptButton = document.getElementById('prompt-button') as HTMLButtonElement;
const stopButton = document.getElementById('stop-button') as HTMLButtonElement;
const refreshButton = document.getElementById('refresh-button') as HTMLButtonElement;

// One client for the page's lifetime. The decoder is rebuilt on refresh.
const pubsubDeviceClient = createClient({ key: config.ABLY_KEY, clientId: 'user' });

const channel = pubsubDeviceClient.channels.get(CHANNEL_NAME);

let decoder: ReturnType<typeof vercelDecoder> | undefined;
let messages: UIMessage[] = [];
let merge: ReturnType<typeof createMerge>;
// The requestIds of the responses still streaming.
const streaming = new Set<string>();
let ready = false;
// The open request to the agent. Aborting it stops the response.
let agentRequest: AbortController | undefined;

const render = () => {
  if (messages.length === 0) {
    responseEl.className = 'text-gray-400';
    responseEl.textContent = 'Select the prompt below to stream a response.';
  } else {
    responseEl.className = '';
    responseEl.innerHTML = messages
      .map((message) => {
        const text = message.parts
          .filter((part) => part.type === 'text')
          .map((part) => (part as { text: string }).text)
          .join('');
        return `<div class="mb-3"><span class="font-bold capitalize">${message.role}: </span>${text}</div>`;
      })
      .join('');
  }

  const isStreaming = streaming.size > 0;
  stopButton.style.display = isStreaming ? 'inline-block' : 'none';
  promptButton.disabled = !ready || isStreaming;
};

// Put a message in the list by id, so each fuller state of a response replaces the last one.
const upsert = (message: UIMessage) => {
  messages = messages.some((m) => m.id === message.id)
    ? messages.map((m) => (m.id === message.id ? message : m))
    : [...messages, message];
  render();
};

const apply = ({ event, message }: Delivery<VercelEvent>) => {
  if (event === undefined) return;
  if (event.type === 'user-message') {
    upsert(event.message);
    return;
  }
  const requestId = String(message.extras?.headers?.requestId ?? '');
  if (event.type === 'start') streaming.add(requestId);
  if (event.type === 'finish' || event.type === 'abort') streaming.delete(requestId);
  merge(event as UIMessageChunk, requestId);
  render();
};

// Render the stored conversation, then subscribe a new decoder, which attaches
// the channel and rewinds it from the stored serial. Called on load and on
// refresh: a response that streamed while the page was away is restored, and
// one still streaming carries on.
const load = async () => {
  ready = false;
  messages = [];
  streaming.clear();
  merge = createMerge(upsert);
  render();
  try {
    const response = await fetch(`/api/conversation?channel=${encodeURIComponent(CHANNEL_NAME)}`);
    const stored = (await response.json()) as Conversation;
    messages = stored.messages;
    // With no stored serial yet, the channel attaches without a rewind.
    if (stored.serial) await channel.setOptions({ params: { rewind: stored.serial } });
    // A decoder from before a refresh has already seen the messages the rewind
    // delivers again, so each subscription gets a new one.
    decoder = vercelDecoder();
    decoder.onEvent(apply);
    decoder.onError((error) => console.error('decode failed', error));
    await channel.subscribe(decoder.receive);
    ready = true;
    render();
  } catch (error) {
    responseEl.className = 'text-red-500';
    responseEl.textContent = `Failed to load the conversation: ${String(error)}`;
  }
};

const handlePrompt = async () => {
  const message: UIMessage = {
    id: crypto.randomUUID(),
    role: 'user',
    parts: [{ type: 'text', text: 'What is Ably AI Transport?' }],
  };
  // The agent publishes the prompt to the channel, so it reaches every client,
  // this one included, then streams the response. The request stays open until
  // the response ends.
  const controller = new AbortController();
  agentRequest = controller;
  try {
    await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelName: CHANNEL_NAME, message }),
      signal: controller.signal,
    });
  } catch (error) {
    if (!controller.signal.aborted) console.error('agent request failed', error);
  }
};

const handleStop = () => {
  agentRequest?.abort();
};

// Simulate a page refresh: unsubscribe the decoder and detach the channel, so
// the next attach rewinds again. The conversation is restored after the view
// briefly clears, as reloading the page does.
const refresh = async () => {
  if (decoder) channel.unsubscribe(decoder.receive);
  await channel.detach();
  await load();
};

promptButton.onclick = handlePrompt;
stopButton.onclick = handleStop;
refreshButton.onclick = refresh;

void load();
