# AI Transport token streaming

Stream AI/LLM responses to clients in realtime using the [Ably AI Transport SDK](/docs/ai-transport).

AI Transport streams a response by appending tokens to one channel message as the model generates them. Every subscribed client receives each token as it arrives, and a client that joins late, refreshes, or reconnects receives the response so far, then the rest of it live.

This example uses the transport through the React provider and hook. The model is mocked so the example runs without a model provider key, and the agent runs in the browser so the example is self-contained. The AI Transport SDK code is the same as a production integration, where the agent runs on your server and the token stream comes from your model provider, for example `streamText(...).toUIMessageStream()` from the Vercel AI SDK.

## Resources

Use the following AI Transport SDK methods to implement token streaming:

- [`createTransport()`](/docs/ai-transport/api/javascript/transport/transport#create-transport): creates a transport for the conversation's channel with the [Vercel codec](/docs/ai-transport/api/javascript/vercel/codec).
- [`transport.pipe()`](/docs/ai-transport/api/javascript/transport/transport#pipe): reads the model's output stream on the agent and appends each token to the channel message.
- [`transport.send()`](/docs/ai-transport/api/javascript/transport/transport#send): publishes the user's message, and the `abort` event the agent sends when a response is cancelled.
- [`TransportProvider`](/docs/ai-transport/api/react/transport-provider) and [`useTransport()`](/docs/ai-transport/api/react/use-transport): create the transport for the conversation's channel and make it available to the component.
- [`transport.subscribe()`](/docs/ai-transport/api/javascript/transport/transport#subscribe): receives every message on the channel, with the channel's history replayed first, so a client that refreshes sees the response so far.

Find out more about [AI Transport](/docs/ai-transport) and [token streaming](/docs/ai-transport/streaming/token-streaming).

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
