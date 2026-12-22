# Synchronize key/value map data structures with LiveMap

Enable clients to update and synchronize key/value data in an application in realtime.

[`LiveMap`](https://ably.com/docs/liveobjects/map) is a key/value data structure that synchronizes its state across users in realtime. It enables you to store primitive values, such as numbers, strings, booleans, binary data, JSON-serializable objects or arrays and other live [object types](https://ably.com/docs/liveobjects/concepts/objects#object-types), enabling you to build complex, hierarchical channel objects.

`LiveMap` can be used to store both predefined and dynamic datasets that need to be updated in realtime. It is ideal for scenarios such as collaborative task management, live leaderboards, multiplayer game state, shared settings, or live dashboards.

`LiveMap` is a feature of [LiveObjects](https://ably.com/docs/liveobjects), which provides a serverless, durable, and scalable way to create, update, and subscribe to shared state across large numbers of connected clients at any scale. LiveObjects is built on [channels](https://ably.com/docs/channels) and provides the same [performance guarantees and scaling potential](https://ably.com/docs/platform/architecture).

## Resources

Use the following methods to interact with a `LiveMap` in your application:

- [`channel.object.get()`](https://ably.com/docs/liveobjects/concepts/path-object): retrieve a [`PathObject`](https://ably.com/docs/liveobjects/concepts/path-object) reference to the [channel object](https://ably.com/docs/liveobjects/concepts/objects#channel-object). Use this `PathObject` to update and subscribe to data via:
  - [`get(key)`](https://ably.com/docs/liveobjects/concepts/path-object#navigate): navigate to child paths within the `PathObject`, such as entries in a `LiveMap`.
  - [`set(key, value)`](https://ably.com/docs/liveobjects/concepts/path-object#update): assign a value to a key in the `LiveMap`.
  - [`remove(key)`](https://ably.com/docs/liveobjects/concepts/path-object#delete): send an [operation](https://ably.com/docs/liveobjects/concepts/operations) to remove a key from the `LiveMap`.
  - [`value()`](https://ably.com/docs/liveobjects/concepts/path-object#read-values): read the current value at the specified path.
  - [`entries()`](https://ably.com/docs/liveobjects/concepts/path-object#iterate): iterate over key-value pairs in the `LiveMap`.
  - [`subscribe()`](https://ably.com/docs/liveobjects/concepts/path-object#subscribe): subscribe to updates at the specified path by registering a listener.
  - [`batch()`](https://ably.com/docs/liveobjects/concepts/path-object#batch-multiple-updates): group multiple operations into a single message for atomic updates.
- [`LiveMap.create()`](https://ably.com/docs/liveobjects/map#create): create a new `LiveMap` instance.

Find out more about [PathObject](https://ably.com/docs/liveobjects/concepts/path-object) and [LiveMap](https://ably.com/docs/liveobjects/map).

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
    pnpm run liveobjects-live-map-javascript
    ```

7. Try it out by opening two tabs to [http://localhost:5173/](http://localhost:5173/) with your browser to see the result.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
