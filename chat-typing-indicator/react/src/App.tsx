import { useEffect, useState } from 'react';
import {
  TypingSetEvent,
  createChatClient,
  TypingOptions,
} from '@ably/chat';
import {
  useTyping,
  useChatClient,
  useRoom,
  ChatClientProvider,
  ChatRoomProvider,
} from '@ably/chat/react';
import { createClient } from '@ably/pubsub-device';
import { config } from './config';
import './styles/styles.css';

const mockNames = ['Bob', 'Jane', 'John', 'Sammy'];
const mockName = () => mockNames[Math.floor(Math.random() * mockNames.length)];

const pubsubDeviceClient = createClient({ key: config.ABLY_KEY, clientId: mockName() });
const chatClient = createChatClient(pubsubDeviceClient);

const typingOptions: TypingOptions = {
  heartbeatThrottleMs: 5000,
};

const Loading = () => <div>Loading...</div>;

const ChatInput = () => {
  const { keystroke, currentTypers } = useTyping({
    listener: (event: TypingSetEvent) => {
      console.log('Typing set event received: ', event);
    },
  });
  const { clientId } = useChatClient();

  const typingClientIds = currentTypers.map((typer) => typer.clientId).filter((id) => id !== clientId);
  const clientsTyping = typingClientIds.join(' and ');
  const typingIndicatorText = clientsTyping
    ? `${clientsTyping} ${typingClientIds.length === 1 ? 'is' : 'are'} typing`
    : '';

  return (
    <div id="typing-indicator" className="container">
      <div className="inner">
        <input
          type="text"
          id="user-input"
          className="uk-input uk-width-1-1 uk-border-rounded-left"
          placeholder="Start typing..."
          onKeyDown={keystroke}
        />
        <label id="user-input-label" htmlFor="user-input">
          {typingIndicatorText}
        </label>
      </div>
    </div>
  );
};

function ChatApp() {
  const { roomStatus, connectionStatus } = useRoom();

  if (roomStatus !== 'attached' || connectionStatus !== 'connected') {
    return <Loading />;
  }

  return (
    <div>
      <ChatInput />
    </div>
  );
}

export default function App() {
  const [roomName, setRoomName] = useState('chat-typing-indicator');

  useEffect(() => {
    const name = config.ROOM_NAME;

    if (name !== null) {
      setRoomName(name);
    }
  }, []);

  return (
    <div className="min-h-screen">
      <ChatClientProvider client={chatClient}>
        <ChatRoomProvider
          name={roomName}
          options={{
            typing: typingOptions,
          }}
        >
          <ChatApp />
        </ChatRoomProvider>
      </ChatClientProvider>
    </div>
  );
}
