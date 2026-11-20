# Build a collaborative canvas with LiveObjects

Enable clients to add, move, resize, recolor and delete shapes on a shared canvas, with every change synchronized in realtime.

Each shape on the canvas is a [`LiveMap`](/docs/liveobjects/map) that holds its type, color, position and size. The shapes are stored by ID in the [channel object](/docs/liveobjects/concepts/objects#channel-object) of a single channel, so every client that attaches to the channel sees the same canvas. Because each shape is its own `LiveMap`, one client can recolor a shape while another moves it without either change being lost.

Moving or resizing a shape changes several of its properties at once, and a multi-selection changes several shapes at once. The example groups those changes with [batch operations](/docs/liveobjects/batch), which publish them as a single channel message that Ably applies atomically. Other clients never see a shape with its new `x` but its old `y`, or see only some of the selected shapes move. Recoloring or deleting a multi-selection uses a batch in the same way.

The canvas itself is drawn with [Konva](https://konvajs.org/). Konva handles dragging, and its `Transformer` provides the selection box and resize handles for one shape or several. The example only adds what keeps the canvas in sync: it reads each shape from the channel object, and writes the position and size that Konva reports back as the user drags.

A collaborative canvas is the basis of applications such as whiteboards, diagramming and design tools, slide editors, and floor or seating planners.

The canvas is built with [LiveObjects](/docs/liveobjects), which provides a serverless, durable, and scalable way to create, update, and subscribe to shared state across large numbers of connected clients at any scale. LiveObjects is built on [channels](/docs/channels) and provides the same [performance guarantees and scaling potential](/docs/platform/architecture).

## Resources

Use the following methods to build a collaborative canvas with LiveObjects:

- [`channel.object.get()`](/docs/liveobjects/concepts/path-object): retrieve a [`PathObject`](/docs/liveobjects/concepts/path-object) for the [channel object](/docs/liveobjects/concepts/objects#channel-object). The client registers the `LiveObjects` plugin and the channel is attached with the `object_subscribe` and `object_publish` [modes](/docs/channels/options#modes). Use this `PathObject` to read and write the shapes:
  - [`compact()`](/docs/liveobjects/concepts/path-object#read-values): read a snapshot of every shape on the canvas.
  - [`subscribe()`](/docs/liveobjects/concepts/path-object#subscribe): register a listener that redraws the canvas whenever any client changes a shape.
  - [`set(key, value)`](/docs/liveobjects/concepts/path-object#update): add a shape to the canvas.
  - [`batch()`](/docs/liveobjects/batch): group the operations that move, resize, recolor or delete the selected shapes into a single message.
- [`LiveMap.create()`](/docs/liveobjects/map#create): create the `LiveMap` that holds a new shape.
- [`Stage`, `Layer`, `Shape` and `Transformer`](https://konvajs.org/docs/overview.html) from `konva`: draw the shapes, drag them and resize them.

Find out more about [batch operations](/docs/liveobjects/batch), [PathObject](/docs/liveobjects/concepts/path-object) and [LiveMap](/docs/liveobjects/map).

## Use the canvas

- Select a shape in the toolbar to add it to the canvas. Use the color picker to set the color of new shapes and of the selected shapes.
- Drag a shape to move it. Drag a handle on the selection to resize it.
- Hold Shift and select shapes, or drag across an empty part of the canvas, to select several shapes. Move, resize, recolor or delete them together.
- Press Delete or Backspace, or use the delete button in the toolbar, to remove the selected shapes.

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
    pnpm run liveobjects-canvas-javascript
    ```

7. Try it out by opening two tabs to [http://localhost:5173/](http://localhost:5173/) with your browser to see the result.

## Open in CodeSandbox

In CodeSandbox, rename the `.env.example` file to `.env.local` and update the value of your `VITE_ABLY_KEY` variable to use your Ably API key.
