# AI Transport with AG-UI

Stream an AG-UI agent's events to every client over an Ably channel, using the [Ably AI Transport SDK](/docs/ai-transport).

Without AI Transport, an AG-UI agent streams a run's events in the HTTP response to the request that started the run, so only the tab that started it sees the run, and a reload or a dropped connection loses it. With AI Transport, the agent publishes its AG-UI events on the thread's Ably channel with the AG-UI adaptor, and each client reads them back with the AG-UI decoder. The run outlives the request, so a tab that reloads during a run replays it from the channel, and every tab subscribed to the thread shows the same run.

The agent is mocked so the example runs without a model provider key. The AI Transport SDK code is the same as a production integration, where the events come from your AG-UI agent.

The server code is in `src/server/`. The example has no server, so `routes.ts` replaces `window.fetch` and sends the client's requests for `/api/agent` and `/api/conversation` to handlers that run in the browser. The client calls `fetch` as it would in production:

- `POST /api/agent` publishes the run's input to the channel, streams the run, and saves the user's message and the assistant's message to the store with their [serials](/docs/ai-transport/conversation/history#store-serial). The client aborts the request to stop the run. The agent then publishes `RUN_FINISHED` with a `cancelled` outcome, which ends the run on every client.
- `GET /api/conversation` returns the stored messages and serial. The client renders the messages, then [rewinds the channel from the serial](/docs/ai-transport/conversation/history#joining) to receive everything after it, so it joins at a [run boundary](/docs/ai-transport/api/javascript/ag-ui#run-boundary) and receives a run that is still in progress from its `RUN_STARTED` event.

The store is held in memory, so it survives the Refresh button but not a reload of the page.

## Resources

Use the following methods to stream AG-UI events with AI Transport:

- [`agUiAdaptor()`](/docs/ai-transport/api/javascript/ag-ui#ag-ui-adaptor): wraps the thread's channel, so the agent can publish AG-UI events on it.
- [`adaptor.pipeEach()`](/docs/ai-transport/api/javascript/agent-adaptor#pipe-each): reads the run's events on the agent, writes each one to the channel, and hands back each event with its serial, so the agent can save the assistant's message as far as it streamed.
- [`adaptor.send()`](/docs/ai-transport/api/javascript/agent-adaptor#send): publishes the run's input as a `run-input` event, and the `RUN_FINISHED` event the agent sends when a run is stopped. It returns the serial of each.
- [`agUiDecoder()`](/docs/ai-transport/api/javascript/ag-ui#ag-ui-decoder): turns each message the channel delivers back into AG-UI events, so the client builds each message's text from its `TEXT_MESSAGE_CONTENT` events. Subscribe [`decoder.receive`](/docs/ai-transport/api/javascript/decoder#receive) to the channel, and receive the events with [`decoder.onEvent()`](/docs/ai-transport/api/javascript/decoder#on-event).
- [`ChannelProvider`](/docs/getting-started/react#step-2-channel-provider): provides the channel with the `rewind` param set to the stored serial. Under `ChannelProvider`, subscribing does not attach the channel, so the component subscribes the decoder and then calls `channel.attach()`.

Find out more about [AG-UI with AI Transport](/docs/ai-transport/api/javascript/ag-ui), including the [events that change on the wire](/docs/ai-transport/api/javascript/ag-ui#wire-changes).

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

5. Enable the **Message annotations, updates, deletes, and appends** [channel rule](/docs/ai-transport/setup/channel-rules) for `ai:*` in your Ably app. AI Transport appends each token to a channel message, which the rule allows, and the example's channels start with `ai:`.

6. Install dependencies:

    ```sh
    pnpm install
    ```

7. Run the server:

    ```sh
    pnpm run ai-transport-ag-ui-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to start a run.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
