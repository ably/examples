import { createClient } from '@ably/pubsub-device';
import { createTransport, untilEvent, type Delivery, type Transport } from '@ably/ai-transport';
import { vercel, type VercelEvent } from '@ably/ai-transport/vercel';
import type { UIMessage, UIMessageChunk } from 'ai';
import { runAgent } from './agent';
import { config } from './config';
import { createMerge } from './merge';

// Generate a unique channel name for this demo.
const CHANNEL_NAME = `ai:token-streaming-${crypto.randomUUID()}`;

const responseEl = document.getElementById('response-text') as HTMLDivElement;
const promptButton = document.getElementById('prompt-button') as HTMLButtonElement;
const stopButton = document.getElementById('stop-button') as HTMLButtonElement;
const refreshButton = document.getElementById('refresh-button') as HTMLButtonElement;

// One client for the page's lifetime. The transport is rebuilt on refresh.
const pubsubDeviceClient = createClient({ key: config.ABLY_KEY, clientId: 'user' });

// This example has no store of its own, so a new subscription replays the whole
// channel before live messages. An app with a store replays from the serial it
// stored with `fromSerial`.
const allHistory = untilEvent<VercelEvent>(() => false);

let transport: Transport<VercelEvent>;
let messages: UIMessage[] = [];
let merge: ReturnType<typeof createMerge>;
// The requestIds of the responses still streaming.
const streaming = new Set<string>();
let ready = false;
// Stands in for the HTTP request to the agent. Aborting it cancels the response.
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

// Create a transport for the channel and subscribe, replaying the channel's
// history first. Called on load and on refresh: a response that streamed while
// the page was away is restored, and one still streaming carries on.
const connect = () => {
  ready = false;
  messages = [];
  streaming.clear();
  merge = createMerge(upsert);
  transport = createTransport({ client: pubsubDeviceClient, channelName: CHANNEL_NAME, codec: vercel });
  transport
    .subscribe(apply, { history: { replay: allHistory } })
    .replayed.then(() => {
      ready = true;
      render();
    })
    .catch((error) => {
      responseEl.className = 'text-red-500';
      responseEl.textContent = `Failed to load the conversation: ${String(error)}`;
    });
  render();
};

const handlePrompt = async () => {
  const message: UIMessage = {
    id: crypto.randomUUID(),
    role: 'user',
    parts: [{ type: 'text', text: 'What is Ably AI Transport?' }],
  };
  // Publish the user message to the transport, then wake the agent. The user
  // message comes back to every client, this one included, as a delivery.
  await transport.send({ type: 'user-message', message }, { headers: { requestId: message.id } });
  // In production this POSTs the channel name and requestId to your agent
  // endpoint, which reads the prompt from the channel. Here it runs the
  // in-browser agent directly.
  agentRequest = new AbortController();
  await runAgent(CHANNEL_NAME, message.id, agentRequest.signal);
};

const handleStop = () => {
  agentRequest?.abort();
};

// Simulate a page refresh: close the transport and build a fresh one. It replays
// the channel's history, so the conversation is restored after the view
// briefly clears, as reloading the page does.
const refresh = async () => {
  await transport.close();
  connect();
};

promptButton.onclick = handlePrompt;
stopButton.onclick = handleStop;
refreshButton.onclick = refresh;

connect();
