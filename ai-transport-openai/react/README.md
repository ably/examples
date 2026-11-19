# AI Transport with OpenAI

Stream OpenAI Responses API output to every client over an Ably channel, using the [Ably AI Transport SDK](/docs/ai-transport).

Without AI Transport, the agent's HTTP endpoint forwards each Responses API event in the HTTP response to the request that sent the prompt, so only the tab that sent it sees the response, and a reload or a dropped connection loses it. With AI Transport, the agent publishes the Responses API's own stream events on the conversation's Ably channel with the OpenAI adaptor, and each client reads them back with the OpenAI decoder. The response outlives the request, so a tab that reloads during a response replays it from the channel, and every tab subscribed to the conversation shows the same response.

This example mirrors the [OpenAI quickstart](/docs/ai-transport/get-started/openai). The model is mocked so the example runs without an OpenAI API key, and the agent's HTTP endpoint runs in the browser behind a fake server so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent's HTTP endpoint runs on your server and the events come from `client.responses.create({ stream: true })`.

Select the prompt to stream a response. While it streams:

- Select **Reload** to remount the chat as a page reload does. The chat loads the stored conversation, then rewinds the channel to the stored serial, so it replays the response so far and then follows it live.
- Select **Stop** to end the response. The Stop button publishes a cancel message, which the agent receives on the channel. The agent aborts the model call and publishes an `error` event, so every client sees the response end.

## Resources

Use the following methods to stream Responses API output with AI Transport:

- [`openaiAdaptor()`](/docs/ai-transport/api/javascript/openai#openai-adaptor): creates the agent adaptor that publishes the Responses API's events on the conversation's channel.
- [`adaptor.send()`](/docs/ai-transport/api/javascript/agent-adaptor#send): publishes the user's input items, so every client shows them, and returns the serial the agent stores with them.
- [`adaptor.pipe()`](/docs/ai-transport/api/javascript/agent-adaptor#pipe): streams the response's events to the channel, and returns the serial of the last message it published.
- [`openaiDecoder()`](/docs/ai-transport/api/javascript/openai#openai-decoder): decodes the channel's messages back into Responses API events, so the client builds the response's text from its `response.output_text.delta` events.
- [`rewind`](/docs/ai-transport/conversation/history#catch-up): replays the messages after the stored serial as the channel attaches.

Find out more about [OpenAI Responses with AI Transport](/docs/ai-transport/frameworks/openai), including how to [run tools](/docs/ai-transport/frameworks/openai#tools).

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
    pnpm run ai-transport-openai-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to stream a response.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
