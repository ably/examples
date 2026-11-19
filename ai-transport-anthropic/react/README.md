# AI Transport with Anthropic

Stream Claude's replies from the Anthropic Messages API to every client over an Ably channel, using the [Ably AI Transport SDK](/docs/ai-transport).

Without AI Transport, the agent's HTTP endpoint returns the Messages API stream in the HTTP response to the request that sent the prompt, so only the tab that sent it sees the reply, and a reload or a dropped connection loses it. With AI Transport, the agent publishes the Messages API's own stream events on the conversation's Ably channel with the Anthropic adaptor, and each client reads them back with the Anthropic decoder. The reply outlives the request, so a tab that reloads during a reply replays it from the channel, and every tab subscribed to the conversation shows the same reply.

This example mirrors the [Anthropic quickstart](/docs/ai-transport/get-started/anthropic). The model is mocked so the example runs without an Anthropic API key, and the agent's HTTP endpoint runs in the browser behind a fake server so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent's HTTP endpoint runs on your server and the events come from `client.messages.stream()`.

Select the prompt to stream a reply. While it streams:

- Select **Reload** to remount the chat as a page reload does. The chat loads the stored conversation, then rewinds the channel to the stored serial, so it replays the reply so far and then follows it live.
- Select **Stop** to end the reply. The Stop button publishes a cancel message, which the agent receives on the channel. The agent aborts the model call and publishes the Messages API's `error` event, so every client sees the reply end.

## Resources

Use the following methods to stream Messages API replies with AI Transport:

- [`anthropicAdaptor()`](/docs/ai-transport/api/javascript/anthropic#anthropic-adaptor): creates the agent adaptor that publishes the Messages API's events on the conversation's channel.
- [`adaptor.send()`](/docs/ai-transport/api/javascript/agent-adaptor#send): publishes the user's message, so every client shows it, and returns the serial the agent stores with it. The agent also uses it to publish an `error` event when a reply fails or stops.
- [`adaptor.pipe()`](/docs/ai-transport/api/javascript/agent-adaptor#pipe): streams the reply's events to the channel, and returns the serial of the last message it published.
- [`anthropicDecoder()`](/docs/ai-transport/api/javascript/anthropic#anthropic-decoder): decodes the channel's messages back into Messages API events, so the client builds the reply's text from its text deltas.
- [`rewind`](/docs/ai-transport/conversation/history#catch-up): replays the messages after the stored serial as the channel attaches.

Find out more about [Anthropic Messages with AI Transport](/docs/ai-transport/frameworks/anthropic), including how to [handle a failed reply](/docs/ai-transport/frameworks/anthropic#errors) and [run tools](/docs/ai-transport/frameworks/anthropic#tools).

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
    pnpm run ai-transport-anthropic-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to stream a reply.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
