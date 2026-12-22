# AI Transport with AG-UI

Stream an AG-UI agent's runs over an Ably channel, using the [Ably AI Transport SDK](https://ably.com/docs/ai-transport).

In [AG-UI](https://docs.ag-ui.com), a thread is a conversation, and each response of your agent is a run. AG-UI's `HttpAgent` reads each run from the response to the request that sent the run, so a reload or a dropped connection loses the run.

With AI Transport, your agent publishes the run's AG-UI events on the thread's Ably channel with the AG-UI adapter, and `AblyAgent`, from AI Transport's AG-UI client adapter, takes the place of `HttpAgent`. It still POSTs each run to your agent's HTTP endpoint, but reads the run's events from the channel. The run outlives the request, so a tab that reloads during a run can join it and follow it to its end. `AblyAgent`'s messages, state and subscribers work as they do with `HttpAgent`.

This example mirrors the [AG-UI quickstart](https://ably.com/docs/ai-transport/get-started/ag-ui). The agent is mocked so the example runs without a model provider key. The AI Transport SDK code is the same as a production integration, where the events come from your AG-UI agent.

The server code is in `src/server/`. The example has no server, so `routes.ts` replaces `window.fetch` and sends the client's requests for `/api/` to handlers that run in the browser. The client calls `fetch` as it would in production:

- `POST /api/agent` answers each run's POST straight away, then streams the run with the AG-UI adapter, and stores it when it ends, with the [serial](https://ably.com/docs/ai-transport/conversation/history#store-serial) of its last message.
- `POST /api/agent/cancel` stops a run by its `runId`.
- `GET /api/conversation` returns the stored thread, which the chat loads before it joins a run in progress.

Select the prompt to start a run. While it streams:

- Select **Reload** to remount the page with a new Ably client, as a page reload does. The chat loads the stored thread, then joins the run in progress from the channel.
- Select **Stop** to end the run. `abortRun()` ends it in this tab only, so the chat also sends a cancel request, and the agent ends the run as cancelled.

The store is held in memory, so it survives the Reload button but not a reload of the page.

## Resources

Use the following methods to stream AG-UI runs with AI Transport:

- [`agUiAdapter()`](https://ably.com/docs/ai-transport/api/javascript/ag-ui#ag-ui-adapter) and [`adapter.pipeEach()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#pipe-each): publish the run's AG-UI events on the thread's channel, and hand back each event with the serial of the message it landed on, so the agent stores the run with the serial of its end.
- [`adapter.send()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#send): publishes the `RUN_FINISHED` that ends a stopped run, or the `RUN_ERROR` of a run that failed.
- [`new AblyAgent()`](https://ably.com/docs/ai-transport/api/javascript/ag-ui/client#create-ably-agent): creates an `AblyAgent` for a thread's channel. `ThreadAgent` in `join.ts` extends the class to join a run in progress.
- [`agUiDecoder()`](https://ably.com/docs/ai-transport/api/javascript/ag-ui#ag-ui-decoder): turns the channel's messages back into AG-UI events. `readRunsAfter()` in `join.ts` uses it to [join a run in progress](https://ably.com/docs/ai-transport/frameworks/ag-ui#join).
- [`connectAgent()`](https://ably.com/docs/ai-transport/api/javascript/ag-ui/client#connect-agent): applies the events that the agent's `connect()` returns. `ThreadAgent` overrides `connect()` to return `readRunsAfter()`, and the chat passes it the stored serial in `forwardedProps`.
- [`abortRun()`](https://ably.com/docs/ai-transport/api/javascript/ag-ui/client#abort-run): ends the run in this tab. The chat's subscriber then sends the cancel request that [stops the agent](https://ably.com/docs/ai-transport/frameworks/ag-ui#stop).

Find out more about [AG-UI with AI Transport](https://ably.com/docs/ai-transport/frameworks/ag-ui), and how the quickstart [stores the thread](https://ably.com/docs/ai-transport/get-started/ag-ui#store) and [queues the runs of each thread](https://ably.com/docs/ai-transport/get-started/ag-ui#runs).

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

5. Enable the **Message annotations, updates, deletes, and appends** [channel rule](https://ably.com/docs/ai-transport/setup/channel-rules) for `ai:*` in your Ably app. AI Transport appends each text delta to a channel message, which the rule allows, and the example's channels start with `ai:`.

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
