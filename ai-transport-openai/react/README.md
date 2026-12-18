# AI Transport with OpenAI

Stream OpenAI Responses API output to every client over an Ably channel, using the [Ably AI Transport SDK](https://ably.com/docs/ai-transport).

Without AI Transport, the agent's HTTP endpoint forwards each Responses API event in the HTTP response to the request that sent the prompt, so only the tab that sent it sees the response, and a reload or a dropped connection loses it. With AI Transport, the agent publishes the Responses API's own stream events on the conversation's Ably channel with the OpenAI adapter, and each client reads them back with the OpenAI decoder. The response outlives the request, so a tab that reloads during a response replays it from the channel, and every tab subscribed to the conversation shows the same response.

This example mirrors the [OpenAI quickstart](https://ably.com/docs/ai-transport/get-started/openai). The model is mocked so the example runs without an OpenAI API key. The AI Transport SDK code is the same as a production integration, where the events come from `client.responses.create({ stream: true })`.

The server code is in `src/server/`. The example has no server, so `routes.ts` replaces `window.fetch` and sends the client's requests for `/api/agent` and `/api/conversation` to handlers that run in the browser. The client calls `fetch` as it would in production:

- `POST /api/agent` publishes the prompt to the channel, streams the response, and saves both to the store with their [serials](https://ably.com/docs/ai-transport/conversation/history#store-serial). The client aborts the request to stop the response. The Responses API has no event for a stopped response, so the agent publishes an `error` event, which ends the response on every client.
- `GET /api/conversation` returns the stored items and serial. The client renders the items, then [rewinds the channel from the serial](https://ably.com/docs/ai-transport/conversation/history#joining) to receive everything after it, including a response that is still streaming.

The store is held in memory, so it survives the Refresh button but not a reload of the page.

## Resources

Use the following methods to stream Responses API output with AI Transport:

- [`openaiAdaptor()`](https://ably.com/docs/ai-transport/api/javascript/openai#openai-adapter): wraps the conversation's channel, so the agent can publish the Responses API's events on it.
- [`adaptor.pipeEach()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#pipe-each): reads the response's events on the agent, writes each one to the channel, and hands back each event with its serial, so the agent can save the response as far as it streamed.
- [`adaptor.send()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#send): publishes the user's input items, and the `error` event the agent sends when a response is stopped. It returns the serial of each.
- [`openaiDecoder()`](https://ably.com/docs/ai-transport/api/javascript/openai#openai-decoder): turns each message the channel delivers back into Responses API events, so the client builds the response's text from its `response.output_text.delta` events. Subscribe [`decoder.receive`](https://ably.com/docs/ai-transport/api/javascript/decoder#receive) to the channel, and receive the events with [`decoder.onEvent()`](https://ably.com/docs/ai-transport/api/javascript/decoder#on-event).
- [`ChannelProvider`](https://ably.com/docs/getting-started/react#step-2-channel-provider): provides the channel with the `rewind` param set to the stored serial. Under `ChannelProvider`, subscribing does not attach the channel, so the component subscribes the decoder and then calls `channel.attach()`.

Find out more about [OpenAI Responses with AI Transport](https://ably.com/docs/ai-transport/frameworks/openai), including how to [run tools](https://ably.com/docs/ai-transport/frameworks/openai#tools).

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
    pnpm run ai-transport-openai-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to stream a response.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
