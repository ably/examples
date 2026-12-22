import { createClient, type PubSubClient } from '@ably/pubsub-device';
import { nanoid } from 'nanoid';
import { config } from './config';

let pubsubDeviceClient: PubSubClient | null = null;

const connect = () => {
  const newClient = createClient({
    key: config.ABLY_KEY,
    clientId: nanoid(),
  });

  newClient.connection.on((stateChange) => {
    document.getElementById('status').textContent = `Connection State: ${stateChange.current}`;
    const button = document.getElementById('button-status');
    button.textContent = stateChange.current === 'connected' ? 'Disconnect' : 'Connect';

    console.log(`Connection state changed to: ${stateChange.current}`);
  });

  pubsubDeviceClient = newClient;
};

const disconnect = () => {
  if (pubsubDeviceClient) {
    pubsubDeviceClient.close();
    pubsubDeviceClient = null;
  }
};

document.getElementById('button-status').addEventListener('click', () => {
  const buttonText = document.getElementById('button-status').textContent;
  console.log('Button text content:', buttonText);
  if (buttonText === 'Connect') {
    connect();
  } else {
    disconnect();
  }
});
