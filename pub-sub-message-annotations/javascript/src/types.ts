import type { InboundMessage } from '@ably/pubsub-device';

export type AnnotationType = {
  key: string;
  color: string;
  label: string;
};

export type MessageWithSerial = InboundMessage & { serial: string };

export function hasSerial(message: InboundMessage): message is MessageWithSerial {
  return typeof message.serial === 'string';
}
