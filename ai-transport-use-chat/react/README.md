# AI Transport with Vercel AI SDK useChat

Stream AI responses into the Vercel AI SDK's `useChat` hook over an Ably channel, using the [Ably AI Transport SDK](https://ably.com/docs/ai-transport).

By default, `useChat` reads each response from the HTTP response to the request that sent the message, so a reload or a dropped connection loses the response. AI Transport's chat transport takes the place of that default transport. It still POSTs the conversation to your agent's HTTP endpoint, but the agent streams the response over the conversation's Ably channel, and the chat transport passes each chunk to `useChat` as it arrives. The response outlives the request, so a tab that reloads during a response can resume it. `useChat`'s messages and status work as they do with the default transport.

This example mirrors the [useChat quickstart](https://ably.com/docs/ai-transport/get-started/use-chat). The model is mocked so the example runs without a model provider key, and the agent's HTTP endpoint runs in the browser behind a fake server so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent's HTTP endpoint runs on your server and the response comes from your model provider, for example `streamText()` and `toUIMessageStream()` from the Vercel AI SDK.

Select the prompt to stream a response. While it streams:

- Select **Reload** to remount the chat as a page reload does. The chat loads the stored conversation, then resumes the response from the channel.
- Select **Stop** to end the response. `useChat`'s `stop()` ends it in this tab only, so the Stop button also publishes a cancel message, which the agent receives on the channel.

## Resources

Use the following methods to stream responses into `useChat` with AI Transport:

- [`createChatTransport()`](https://ably.com/docs/ai-transport/api/javascript/vercel/chat-transport#create-chat-transport): creates the chat transport for a conversation's channel. Pass it to `useChat` as its `transport`.
- [`useChat()`](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat) with `resume: true`: [resumes a response](https://ably.com/docs/ai-transport/frameworks/vercel-ai-sdk-ui#resume) that is still streaming when the chat mounts, as after a reload.
- [`transport.close()`](https://ably.com/docs/ai-transport/api/javascript/vercel/chat-transport#close): stops the transport from reading the channel, and leaves the agent running. `useChat` does not close its transport, so close it when the conversation goes away.
- [`vercelAdaptor()`](https://ably.com/docs/ai-transport/api/javascript/vercel#vercel-adapter) and [`adaptor.pipe()`](https://ably.com/docs/ai-transport/api/javascript/agent-adapter#pipe): stream the agent's response to the conversation's channel.

Find out more about [Vercel AI SDK UI with AI Transport](https://ably.com/docs/ai-transport/frameworks/vercel-ai-sdk-ui), including how to [stop a response](https://ably.com/docs/ai-transport/frameworks/vercel-ai-sdk-ui#stop) and [plan when turns start and end](https://ably.com/docs/ai-transport/frameworks/vercel-ai-sdk-ui#turn-order).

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
    pnpm run ai-transport-use-chat-react
    ```

8. Try it out by opening [http://localhost:5173/](http://localhost:5173/) with your browser and selecting the prompt to stream a response.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
