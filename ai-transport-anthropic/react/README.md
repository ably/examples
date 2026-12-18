# AI Transport with Anthropic

Stream Claude's replies from the Anthropic Messages API to every client over an Ably channel, using the [Ably AI Transport SDK](https://ably.com/docs/ai-transport).

Without AI Transport, the agent's HTTP endpoint returns the Messages API stream in the HTTP response to the request that sent the prompt, so only the tab that sent it sees the reply, and a reload or a dropped connection loses it. With AI Transport, the agent publishes the Messages API's own stream events on the conversation's Ably channel with the Anthropic adapter, and each client reads them back with the Anthropic decoder. The reply outlives the request, so a tab that reloads during a reply replays it from the channel, and every tab subscribed to the conversation shows the same reply.

This example mirrors the [Anthropic quickstart](https://ably.com/docs/ai-transport/get-started/anthropic). The model is mocked so the example runs without an Anthropic API key. The AI Transport SDK code is the same as a production integration, where the events come from `client.messages.stream()`.

The server code is in `src/server/`. The example has no server, so `routes.ts` replaces `window.fetch` and sends the client's requests for `/api/agent` and `/api/conversation` to handlers that run in the browser. The client calls `fetch` as it would in production:

- `POST /api/agent` publishes the prompt to the channel, streams the reply, and saves both to the store with their [serials](https://ably.com/docs/ai-transport/conversation/history#store-serial). The client aborts the request to stop the reply. The Messages API has no event for a stopped reply, so the agent publishes its `error` event, which ends the reply on every client.
- `GET /api/conversation` returns the stored messages and serial. The client renders the messages, then [rewinds the channel from the serial](https://ably.com/docs/ai-transport/conversation/history#joining) to receive everything after it, including a reply that is still streaming.

The store is held in memory, so it survives the Refresh button but not a reload of the page.

## Resources

Use the following methods to stream Messages API replies with AI Transport:

- [`anthropicAdaptor()`](https://ably.com/docs/ai-transport/api/javascript/anthropic#anthropic-adapter): wraps the conversation's channel, so the agent can publish the Messages API's events on it.
- [`adaptor.pipeEach()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#pipe-each): reads the reply's events on the agent, writes each one to the channel, and hands back each event with its serial, so the agent can save the reply as far as it streamed.
- [`adaptor.send()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#send): publishes the user's message, and the `error` event the agent sends when a reply is stopped. It returns the serial of each.
- [`anthropicDecoder()`](https://ably.com/docs/ai-transport/api/javascript/anthropic#anthropic-decoder): turns each message the channel delivers back into Messages API events, so the client builds the reply's text from its text deltas. Subscribe [`decoder.receive`](https://ably.com/docs/ai-transport/api/javascript/decoder#receive) to the channel, and receive the events with [`decoder.onEvent()`](https://ably.com/docs/ai-transport/api/javascript/decoder#on-event).
- [`ChannelProvider`](https://ably.com/docs/getting-started/react#step-2-channel-provider): provides the channel with the `rewind` param set to the stored serial. Under `ChannelProvider`, subscribing does not attach the channel, so the component subscribes the decoder and then calls `channel.attach()`.

Find out more about [Anthropic Messages with AI Transport](https://ably.com/docs/ai-transport/frameworks/anthropic), including how to [handle a failed reply](https://ably.com/docs/ai-transport/frameworks/anthropic#errors) and [run tools](https://ably.com/docs/ai-transport/frameworks/anthropic#tools).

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

5. Enable the **Message annotations, updates, deletes, and appends** [channel rule](https://ably.com/docs/ai-transport/setup/channel-rules) for `ai:*` in your Ably app. AI Transport appends each token to a channel message, which the rule allows, and the example's channels start with `ai:`.

6. Install dependencies:

    ```sh
    pnpm install
    ```

7. Run the server:

    ```sh
    pnpm run ai-transport-anthropic-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to stream a reply.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
