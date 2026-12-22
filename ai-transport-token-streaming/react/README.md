# AI Transport token streaming

Stream AI/LLM responses to clients in realtime using the [Ably AI Transport SDK](https://ably.com/docs/ai-transport).

AI Transport streams a response by appending tokens to one channel message as the model generates them. Every subscribed client receives each token as it arrives, and a client that joins late, refreshes, or reconnects receives the response so far, then the rest of it live.

This example uses the AI Transport SDK with React, under `PubSubClientProvider` and `ChannelProvider` from `@ably/pubsub-device/react`. The model is mocked so the example runs without a model provider key. The AI Transport SDK code is the same as a production integration, where the token stream comes from your model provider, for example `streamText(...).toUIMessageStream()` from the Vercel AI SDK.

The server code is in `src/server/`. The example has no server, so `routes.ts` replaces `window.fetch` and sends the client's requests for `/api/agent` and `/api/conversation` to handlers that run in the browser. The client calls `fetch` as it would in production:

- `POST /api/agent` publishes the prompt to the channel, streams the response, and saves both to the store with their [serials](https://ably.com/docs/ai-transport/conversation/history#store-serial). The client aborts the request to stop the response.
- `GET /api/conversation` returns the stored messages and serial. The client renders the messages, then [rewinds the channel from the serial](https://ably.com/docs/ai-transport/conversation/history#joining) to receive everything after it, including a response that is still streaming.

The store is held in memory, so it survives the Refresh button but not a reload of the page.

## Resources

Use the following AI Transport SDK methods to implement token streaming:

- [`vercelAdaptor()`](https://ably.com/docs/ai-transport/api/javascript/vercel#vercel-adapter): wraps the conversation's channel, so the agent can publish Vercel AI SDK events on it.
- [`adaptor.pipeEach()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#pipe-each): reads the model's output stream on the agent, appends each token to the channel message, and hands back each event with its serial, so the agent can save the response as far as it streamed.
- [`adaptor.send()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#send): publishes the user's message, and the `abort` event the agent sends when a response is stopped. It returns the serial of each.
- [`vercelDecoder()`](https://ably.com/docs/ai-transport/api/javascript/vercel#vercel-decoder): turns each message the channel delivers back into Vercel AI SDK events. Subscribe [`decoder.receive`](https://ably.com/docs/ai-transport/api/javascript/decoder#receive) to the channel, and receive the events with [`decoder.onEvent()`](https://ably.com/docs/ai-transport/api/javascript/decoder#on-event).
- [`ChannelProvider`](https://ably.com/docs/getting-started/react#step-2-channel-provider): provides the channel with the `rewind` param set to the stored serial. Under `ChannelProvider`, subscribing does not attach the channel, so the component subscribes the decoder and then calls `channel.attach()`.

Find out more about [AI Transport](https://ably.com/docs/ai-transport) and [token streaming](https://ably.com/docs/ai-transport/conversation/token-streaming).

## Getting started

1. Clone the [Ably examples](https://github.com/ably/examples) repository:

    ```sh
    git clone https://github.com/ably/examples.git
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
