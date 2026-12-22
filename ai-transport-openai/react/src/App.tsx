import React from 'react';
import { createClient } from '@ably/pubsub-device';
import { ChannelProvider, PubSubClientProvider } from '@ably/pubsub-device/react';
import type { Delivery } from '@ably/ai-transport';
import { openaiDecoder, type OpenAIEvent } from '@ably/ai-transport/openai';
import type { EasyInputMessage } from 'openai/resources/responses/responses';
import { config } from './config';
import { type Entry, endsResponse, mergeEvent, toEntries } from './merge';
import type { Conversation } from './server/store';
import './styles/styles.css';

// Generate a unique channel name for this demo.
const CHANNEL_NAME = `ai:openai-${crypto.randomUUID()}`;

const PROMPT = 'How does AI Transport work with OpenAI?';

const pubsubDeviceClient = createClient({ key: config.ABLY_KEY, clientId: 'user' });

interface ChatProps {
  initialEntries: Entry[];
  onRemount: () => void;
  // The open request to the agent. Aborting it stops the response.
  agentRequest: React.MutableRefObject<AbortController | undefined>;
}

const Chat: React.FC<ChatProps> = ({ initialEntries, onRemount, agentRequest }) => {
  const channel = pubsubDeviceClient.channels.get(CHANNEL_NAME);
  const [entries, setEntries] = React.useState<Entry[]>(initialEntries);
  const [streaming, setStreaming] = React.useState(false);
  const [ready, setReady] = React.useState(false);

  // Subscribe a decoder, then attach the channel, which applies the rewind. A
  // response that streamed while the page was away is restored, and one still
  // streaming carries on. Each run gets a new decoder, because one from an
  // earlier run has already seen the messages the rewind delivers again.
  React.useEffect(() => {
    // The requestIds of the responses still streaming.
    const open = new Set<string>();
    const decoder = openaiDecoder();
    decoder.onEvent(({ event, message }: Delivery<OpenAIEvent>) => {
      if (event === undefined) {
        return;
      }
      const requestId = String(message.extras?.headers?.requestId ?? '');
      // The adaptor doesn't publish response.created, so the first output item opens the response.
      if (event.type === 'response.output_item.added') {
        open.add(requestId);
      }
      if (endsResponse(event)) {
        open.delete(requestId);
      }
      setStreaming(open.size > 0);
      setEntries((prev) => mergeEvent(prev, event));
    });
    decoder.onError((error) => console.error('decode failed', error));

    // Under ChannelProvider, subscribing does not attach the channel.
    channel
      .subscribe(decoder.receive)
      .then(() => channel.attach())
      .then(() => setReady(true))
      .catch((error) => console.error('attach failed', error));
    return () => channel.unsubscribe(decoder.receive);
  }, [channel]);

  const handlePrompt = async () => {
    const prompt: EasyInputMessage = { role: 'user', content: PROMPT };
    // The agent publishes the prompt to the channel, so it reaches every client,
    // this one included, then streams the response. The request stays open until
    // the response ends.
    const controller = new AbortController();
    agentRequest.current = controller;
    try {
      await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelName: CHANNEL_NAME, requestId: crypto.randomUUID(), prompt }),
        signal: controller.signal,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('agent request failed', error);
      }
    }
  };

  // The agent ends a stopped response with an error event, which reaches every client.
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
      {/* flex-col-reverse keeps the scroll position at the newest message as it streams.
          mb-auto keeps the content at the top until it fills the box. */}
      <div className="p-4 border border-gray-300 rounded-lg bg-gray-50 h-40 overflow-y-auto mb-4 flex flex-col-reverse">
        <div className="mb-auto">
          {entries.length === 0 ? (
            <p className="text-gray-400">Select the prompt below to stream a response.</p>
          ) : (
            entries.map((entry) =>
              entry.role === 'notice' ? (
                <p key={entry.id} className="mb-3 text-sm text-gray-500 italic">
                  {entry.text}
                </p>
              ) : (
                <div key={entry.id} className="mb-3 whitespace-pre-wrap text-base leading-relaxed">
                  <span className="font-bold capitalize">{entry.role}: </span>
                  {entry.text}
                </div>
              ),
            )
          )}
        </div>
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
          {PROMPT}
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
  // Keep one client for the page. Refresh unmounts the chat, detaches the
  // channel and loads the conversation again, so the new chat's attach rewinds
  // the channel from the newly stored serial.
  const [generation, setGeneration] = React.useState(0);
  const [stored, setStored] = React.useState<Conversation>();
  // Held outside the chat, so Stop still reaches a response that started before Refresh.
  const agentRequest = React.useRef<AbortController | undefined>(undefined);

  React.useEffect(() => {
    let current = true;
    fetch(`/api/conversation?channel=${encodeURIComponent(CHANNEL_NAME)}`)
      .then((response) => response.json() as Promise<Conversation>)
      .then((conversation) => current && setStored(conversation))
      .catch((error) => console.error('load failed', error));
    return () => {
      current = false;
    };
  }, [generation]);

  // With no stored serial yet, the channel attaches without a rewind.
  const serial = stored?.serial;
  const options = React.useMemo(() => (serial ? { params: { rewind: serial } } : undefined), [serial]);

  const refresh = async () => {
    setStored(undefined);
    await pubsubDeviceClient.channels.get(CHANNEL_NAME).detach();
    setGeneration((n) => n + 1);
  };

  return (
    <PubSubClientProvider client={pubsubDeviceClient}>
      {stored ? (
        <ChannelProvider channelName={CHANNEL_NAME} options={options}>
          <Chat initialEntries={toEntries(stored.items)} onRemount={refresh} agentRequest={agentRequest} />
        </ChannelProvider>
      ) : (
        <p className="max-w-6xl mx-auto p-5 mt-4 font-sans text-gray-400">Loading the conversation...</p>
      )}
    </PubSubClientProvider>
  );
};

export default App;
