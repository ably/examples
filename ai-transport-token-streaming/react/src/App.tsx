import React from 'react';
import { createClient } from '@ably/pubsub-device';
import { PubSubClientProvider } from '@ably/pubsub-device/react';
import { untilEvent, type Delivery } from '@ably/ai-transport';
import { TransportProvider, useTransport } from '@ably/ai-transport/react';
import { vercel, type VercelEvent } from '@ably/ai-transport/vercel';
import type { UIMessage, UIMessageChunk } from 'ai';
import { runAgent } from './agent';
import { config } from './config';
import { createMerge } from './merge';
import './styles/styles.css';

// Generate a unique channel name for this demo.
const CHANNEL_NAME = `ai:token-streaming-${crypto.randomUUID()}`;

const pubsubDeviceClient = createClient({ key: config.ABLY_KEY, clientId: 'user' });

// This example has no store of its own, so a new subscription replays the whole
// channel before live messages. An app with a store replays from the serial it
// stored with `fromSerial`.
const allHistory = untilEvent<VercelEvent>(() => false);

const Chat: React.FC<{ onRemount: () => void }> = ({ onRemount }) => {
  const { transport } = useTransport<VercelEvent>();
  const [messages, setMessages] = React.useState<UIMessage[]>([]);
  const [streaming, setStreaming] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  // Stands in for the HTTP request to the agent. Aborting it cancels the response.
  const agentRequest = React.useRef<AbortController | undefined>(undefined);

  // Put a message in the list by id, so each fuller state of a response replaces the last one.
  const upsert = React.useCallback((message: UIMessage) => {
    setMessages((prev) =>
      prev.some((m) => m.id === message.id) ? prev.map((m) => (m.id === message.id ? message : m)) : [...prev, message],
    );
  }, []);

  // Subscribe once the transport exists, replaying the channel's history first.
  // A response that streamed while the page was away is restored, and one still
  // streaming carries on.
  React.useEffect(() => {
    if (!transport) return;
    const merge = createMerge(upsert);
    // The requestIds of the responses still streaming.
    const open = new Set<string>();

    const subscription = transport.subscribe(
      ({ event, message }: Delivery<VercelEvent>) => {
        if (event === undefined) return;
        if (event.type === 'user-message') {
          upsert(event.message);
          return;
        }
        const requestId = String(message.extras?.headers?.requestId ?? '');
        if (event.type === 'start') open.add(requestId);
        if (event.type === 'finish' || event.type === 'abort') open.delete(requestId);
        setStreaming(open.size > 0);
        merge(event as UIMessageChunk, requestId);
      },
      { history: { replay: allHistory } },
    );
    subscription.replayed.then(() => setReady(true)).catch(() => setReady(false));
    return () => subscription();
  }, [transport, upsert]);

  const handlePrompt = async () => {
    if (!transport) return;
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
    agentRequest.current = new AbortController();
    await runAgent(CHANNEL_NAME, message.id, agentRequest.current.signal);
  };

  const stop = () => {
    agentRequest.current?.abort();
  };

  return (
    <div className="max-w-6xl mx-auto p-5 font-sans">
      <div className="mt-4 mb-2 flex justify-end">
        <button onClick={onRemount} className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600">
          Refresh
        </button>
      </div>
      <div className="p-4 border border-gray-300 rounded-lg bg-gray-50 h-40 overflow-y-auto mb-4">
        {messages.length === 0 ? (
          <p className="text-gray-400">Select the prompt below to stream a response.</p>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="mb-3 whitespace-pre-wrap text-base leading-relaxed">
              <span className="font-bold capitalize">{message.role}: </span>
              {message.parts.map((part, i) => (part.type === 'text' ? <span key={i}>{part.text}</span> : null))}
            </div>
          ))
        )}
      </div>

      <div className="flex gap-2">
        <button
          onClick={handlePrompt}
          disabled={!ready || streaming}
          className={`px-3 py-2 text-sm border rounded-md transition-colors ${
            !ready || streaming
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
              : 'bg-white hover:bg-blue-50 border-gray-300 hover:border-blue-300 cursor-pointer'
          }`}
        >
          What is Ably AI Transport?
        </button>
        {streaming && (
          <button onClick={stop} className="px-3 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600">
            Stop
          </button>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Keep one client for the page. `generation` keys the transport provider, so
  // Refresh remounts it: the provider closes the old transport, and the new one
  // replays the channel's history.
  const [generation, setGeneration] = React.useState(0);

  return (
    <PubSubClientProvider client={pubsubDeviceClient}>
      <TransportProvider key={generation} channelName={CHANNEL_NAME} codec={vercel}>
        <Chat onRemount={() => setGeneration((n) => n + 1)} />
      </TransportProvider>
    </PubSubClientProvider>
  );
};

export default App;
