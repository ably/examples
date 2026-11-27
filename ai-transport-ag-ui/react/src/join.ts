// Join a run in progress
// By default, a tab that loads the thread during an ongoing run only has the
// thread's messages from your database, because AblyAgent only reads the channel
// for a run that its tab sends. AG-UI's connectAgent() applies the events that
// the agent's connect() returns, and AblyAgent does not implement connect(). To
// show the ongoing run from its beginning and follow it as it streams, this file
// exports ThreadAgent, which extends AblyAgent with a connect() that calls
// readRunsAfter().
import { EventType, type BaseEvent, type RunAgentInput } from '@ag-ui/core';
import type { InboundMessage } from '@ably/pubsub-device';
import { agUiDecoder } from '@ably/ai-transport/ag-ui';
import { AblyAgent, type AblyAgentOptions } from '@ably/ai-transport/ag-ui/client';
import { Observable } from 'rxjs';

// The thread's events after the stored serial. The serial marks the end of the
// last run in your database, so the events after it are the runs that the
// database does not hold yet, such as the run in progress. Their start is in the
// channel's history, and the rest arrives live, to the end of the run.
export function readRunsAfter(channel: AblyAgentOptions['channel'], serial: string | undefined, signal: AbortSignal) {
  return new Observable<BaseEvent>((subscriber) => {
    // Decode messages and pass their events to AG-UI. The join ends once no run is in progress.
    const decoder = agUiDecoder();
    // True from a run's RUN_STARTED until its RUN_FINISHED or RUN_ERROR.
    let runInProgress = false;
    const emit = (messages: InboundMessage[]) => {
      for (const message of messages) {
        for (const { event } of decoder.decode(message)) {
          if (!event) continue;
          runInProgress = event.type !== EventType.RUN_FINISHED && event.type !== EventType.RUN_ERROR;
          subscriber.next(event);
        }
      }
      if (!runInProgress) subscriber.complete();
    };

    // Subscribe and read history to catch up on the channel's messages after the stored serial.
    // Live messages wait in `held` until the history is passed on.
    const held: InboundMessage[] = [];
    let live = false;
    const listener = (message: InboundMessage) => (live ? emit([message]) : held.push(message));
    (async () => {
      // Subscribing attaches the channel, and history with untilAttach ends there, so there's no gap.
      await channel.subscribe(listener);
      // One page is enough in this example app. In production, paginate through history.
      const { items } = await channel.history({ untilAttach: true, limit: 1000 });
      // History runs newest first: keep the messages after the stored serial, oldest first.
      const history = items.filter((message) => !serial || message.serial! > serial).reverse();
      live = true;
      emit([...history, ...held]);
    })().catch((error) => subscriber.error(error));

    // Handle cancellation via the abort signal, which abortRun() aborts. A RUN_ERROR with
    // the code abort makes the chat ask the cancel endpoint to stop the agent.
    signal.addEventListener('abort', () => {
      if (runInProgress) subscriber.next({ type: EventType.RUN_ERROR, message: 'Join aborted', code: 'abort' });
      subscriber.complete();
    });

    return () => channel.unsubscribe(listener);
  });
}

// AblyAgent, with a connect() that joins a run in progress. It reads the
// thread's channel from the agent, and the stored serial from the forwardedProps
// that the chat passes to connectAgent(), so it holds no state of its own.
export class ThreadAgent extends AblyAgent {
  protected override connect(input: RunAgentInput): Observable<BaseEvent> {
    // forwardedProps is untyped, and the chat passes the stored serial there.
    const { serial } = input.forwardedProps as { serial?: string };
    return readRunsAfter(this.channel, serial, this.abortController.signal);
  }
}
