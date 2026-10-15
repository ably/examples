import {
  createClient,
  type InboundMessage,
  type OutboundAnnotation,
  type PubSubClient,
} from '@ably/pubsub-device';
import { clientId, channelName } from './config';

// Singleton Ably client instance
let pubsubDeviceClient: PubSubClient | null = null;

// Lazily creates and returns the Ably client instance with configured clientId
function getClient(): PubSubClient {
  if (!pubsubDeviceClient) {
    pubsubDeviceClient = createClient({
      clientId,
      key: import.meta.env.VITE_ABLY_KEY as string,
    });
  }
  return pubsubDeviceClient;
}

// Returns the configured channel with all annotation modes enabled
export function getChannel() {
  return getClient().channels.get(`${channelName}`, {
    modes: ['PUBLISH', 'SUBSCRIBE', 'ANNOTATION_PUBLISH', 'ANNOTATION_SUBSCRIBE'],
  });
}

// Publishes a new annotation for a specific message
export function publishAnnotation(message: InboundMessage, annotation: OutboundAnnotation) {
  return getChannel().annotations.publish(message, annotation);
}

// Deletes a specific annotation from a message
export function deleteAnnotation(messageSerial: string, annotation: OutboundAnnotation) {
  return getChannel().annotations.delete(messageSerial, annotation);
}
