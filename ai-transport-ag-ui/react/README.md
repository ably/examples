# AI Transport with AG-UI

Stream an AG-UI agent's events to every client over an Ably channel, using the [Ably AI Transport SDK](/docs/ai-transport).

Without AI Transport, an AG-UI agent streams a run's events in the HTTP response to the request that started the run, so only the tab that started it sees the run, and a reload or a dropped connection loses it. With AI Transport, the agent publishes its AG-UI events on the thread's Ably channel with the AG-UI adaptor, and each client reads them back with the AG-UI decoder. The run outlives the request, so a tab that reloads during a run replays it from the channel, and every tab subscribed to the thread shows the same run.

The agent is mocked so the example runs without a model provider key, and the agent's HTTP endpoint runs in the browser behind a fake server so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent's HTTP endpoint runs on your server and the events come from your AG-UI agent.

Select the prompt to start a run. While it streams:

- Select **Reload** to remount the chat as a page reload does. The chat loads the stored thread, then rewinds the channel to the stored serial, so it replays the run from its `RUN_STARTED` event and then follows it live.
- Select **Stop** to end the run. The Stop button publishes a cancel message, which the agent receives on the channel. The agent stops the run, which ends its message and finishes with a `cancelled` outcome, so every client sees the run end.

## Resources

Use the following methods to stream AG-UI events with AI Transport:

- [`agUiAdaptor()`](/docs/ai-transport/api/javascript/ag-ui#ag-ui-adaptor): creates the agent adaptor that publishes AG-UI events on the thread's channel.
- [`adaptor.send()`](/docs/ai-transport/api/javascript/agent-adaptor#send): publishes the run's input as a `run-input` event, so every client shows the user's message, and returns the serial the agent stores with it.
- [`adaptor.pipe()`](/docs/ai-transport/api/javascript/agent-adaptor#pipe): streams the run's events to the channel, and returns the serial of the last message it published.
- [`agUiDecoder()`](/docs/ai-transport/api/javascript/ag-ui#ag-ui-decoder): decodes the channel's messages back into AG-UI events, so the client builds each message's text from its `TEXT_MESSAGE_CONTENT` events.
- [`rewind`](/docs/ai-transport/conversation/history#catch-up): replays the messages after the stored serial as the channel attaches, so a client joins at a [run boundary](/docs/ai-transport/api/javascript/ag-ui#run-boundary).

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
