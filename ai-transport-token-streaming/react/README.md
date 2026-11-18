# AI Transport token streaming

Stream AI/LLM responses to clients in realtime using the [Ably AI Transport SDK](/docs/ai-transport).

AI Transport streams a response by appending tokens to one channel message as the model generates them. Every subscribed client receives each token as it arrives, and a client that joins late, refreshes, or reconnects receives the response so far, then the rest of it live.

This example uses the AI Transport SDK with React, under `PubSubClientProvider` and `ChannelProvider` from `@ably/pubsub-device/react`. The model is mocked so the example runs without a model provider key, and the agent runs in the browser so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent runs on your server and the token stream comes from your model provider, for example `streamText(...).toUIMessageStream()` from the Vercel AI SDK.

The example has no database, so the client [rewinds](/docs/channels/options/rewind#number) the channel by message count to load the conversation. An application with a database [rewinds the channel to the serial it stored](/docs/ai-transport/conversation/history#joining).

## Resources

Use the following AI Transport SDK methods to implement token streaming:

- [`vercelAdaptor()`](/docs/ai-transport/api/javascript/vercel#vercel-adaptor): wraps the conversation's channel, so the agent and the client can publish Vercel AI SDK events on it.
- [`adaptor.pipe()`](/docs/ai-transport/api/javascript/agent-adaptor#pipe): reads the model's output stream on the agent and appends each token to the channel message.
- [`adaptor.send()`](/docs/ai-transport/api/javascript/agent-adaptor#send): publishes the user's message, and the `abort` event the agent sends when a response is cancelled.
- [`vercelDecoder()`](/docs/ai-transport/api/javascript/vercel#vercel-decoder): turns each message the channel delivers back into Vercel AI SDK events. Subscribe [`decoder.receive`](/docs/ai-transport/api/javascript/decoder#receive) to the channel, and receive the events with [`decoder.onEvent()`](/docs/ai-transport/api/javascript/decoder#on-event).
- [`ChannelProvider`](/docs/getting-started/react#step-2-channel-provider): provides the channel with its rewind option. Under `ChannelProvider`, subscribing does not attach the channel, so the component subscribes the decoder and then calls `channel.attach()`.

Find out more about [AI Transport](/docs/ai-transport) and [token streaming](/docs/ai-transport/conversation/token-streaming).

## Getting started

1. Clone the [Ably docs](https://github.com/ably/docs) repository where this example can be found:

    ```sh
    git clone git@github.com:ably/docs.git
    ```

2. Change directory:

    ```sh
    cd examples/
    ```

3. Rename the environment file:

    ```sh
    mv .env.example .env.local
    ```

4. In `.env.local` update the value of `VITE_ABLY_KEY` to be your Ably API key.

5. Install dependencies:

    ```sh
    pnpm install
    ```

6. Run the server:

    ```sh
    pnpm run ai-transport-token-streaming-react
    ```

7. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting a prompt to see realtime AI token streaming.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
