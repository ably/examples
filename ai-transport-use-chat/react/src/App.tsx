import React from 'react';
import { useChat } from '@ai-sdk/react';
import type { UIMessage } from 'ai';
import { createClient } from '@ably/pubsub-device';
import { createChatTransport } from '@ably/ai-transport/vercel';
import { config } from './config';
import './styles/styles.css';

// useChat's id is the conversation's channel name. Each page load starts a new conversation.
const CHAT_ID = `ai:use-chat-${crypto.randomUUID()}`;

const PROMPT = 'How does AI Transport work with useChat?';

const client = createClient({ key: config.ABLY_KEY, clientId: 'user' });

const Chat: React.FC<{ initialMessages: UIMessage[] }> = ({ initialMessages }) => {
  // The conversation's channel. Let the chat transport attach it, because the
  // transport reads the channel's history only back to where the channel attached.
  const channel = client.channels.get(CHAT_ID);
  // One chat transport per conversation, kept across renders. It POSTs the
  // conversation to the agent's HTTP endpoint, /api/chat, and passes useChat the
  // response's chunks as they arrive on the channel.
  const transport = React.useMemo(() => createChatTransport({ channel }), [channel]);
  // useChat does not close its transport, so close it when the chat goes away.
  // Closing the transport leaves the agent running.
  React.useEffect(() => () => transport.close(), [transport]);

  // With resume: true, a chat that mounts while a response is streaming, as after
  // a reload, replays the response so far and then follows it live.
  const { messages, sendMessage, status, stop, error } = useChat({
    id: CHAT_ID,
    messages: initialMessages,
    transport,
    resume: true,
  });
  const busy = status === 'submitted' || status === 'streaming';

  // Tell the agent to stop with a cancel message on the channel, then end the
  // response in this tab. Only the Stop button tells the agent to stop: useChat
  // also aborts its response when the chat unmounts, and a reload should leave
  // the agent running.
  const stopResponse = () => {
    void channel.publish('cancel', {});
    void stop();
  };

  return (
    <>
      {/* flex-col-reverse keeps the scroll position at the newest message as it streams.
          mb-auto keeps the content at the top until it fills the box. */}
      <div className="p-4 border border-gray-300 rounded-lg bg-gray-50 h-40 overflow-y-auto mb-4 flex flex-col-reverse">
        <div className="mb-auto">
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
          {error && <p className="text-red-500">{error.message}</p>}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => void sendMessage({ text: PROMPT })}
          disabled={busy}
          className={`px-3 py-2 text-sm border rounded-md transition-colors ${
            busy
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
              : 'bg-white hover:bg-blue-50 border-gray-300 hover:border-blue-300 cursor-pointer'
          }`}
        >
          {PROMPT}
        </button>
        {status === 'streaming' && (
          <button
            onClick={stopResponse}
            className="px-3 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600"
          >
            Stop
          </button>
        )}
      </div>
    </>
  );
};

const App: React.FC = () => {
  // The stored conversation, loaded from the agent's HTTP endpoint. Undefined while it loads.
  const [initialMessages, setInitialMessages] = React.useState<UIMessage[]>();
  // `generation` keys the chat, so Reload mounts a fresh one.
  const [generation, setGeneration] = React.useState(0);

  // Load the stored conversation, as a page load does. useChat reads its
  // messages only when it starts, so the chat mounts once they have loaded.
  React.useEffect(() => {
    let current = true;
    fetch(`/api/chat?chat=${encodeURIComponent(CHAT_ID)}`)
      .then((response) => response.json())
      .then(({ messages }: { messages: UIMessage[] }) => {
        if (current) setInitialMessages(messages);
      })
      .catch(console.error);
    return () => {
      current = false;
    };
  }, [generation]);

  // Simulate a page reload: unmount the chat, load the stored conversation again,
  // and mount a fresh chat. It resumes a response that is still streaming.
  const reload = () => {
    setInitialMessages(undefined);
    setGeneration((n) => n + 1);
  };

  return (
    <div className="max-w-6xl mx-auto p-5 font-sans">
      <div className="mt-4 mb-2 flex justify-end">
        <button onClick={reload} className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600">
          Reload
        </button>
      </div>
      {initialMessages && <Chat key={generation} initialMessages={initialMessages} />}
    </div>
  );
};

export default App;
