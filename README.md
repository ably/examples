# Ably examples

Small, runnable apps that each show one thing you can build with [Ably](https://ably.com): AI responses that reach every device, chat rooms, live cursors, shared state and more. Each one runs live, with its code beside it, at [ably.com/examples](https://ably.com/examples), and you can clone this repository to run any of them yourself.

<!-- examples-list:start -->
<!-- Generated from the examples list. Edits between these markers are overwritten. -->

**33 examples:** [AI Transport](#ai-transport) (5) · [Pub/Sub](#pubsub) (11) · [Chat](#chat) (8) · [Spaces](#spaces) (4) · [LiveObjects](#liveobjects) (3) · [Platform](#platform) (2)

Select an example's name to try it live, or a language to read its code.

## AI Transport

Deliver an AI agent's responses to every device the user has open, as the agent writes them. [Read the AI Transport docs](https://ably.com/docs/ai-transport).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/ai-transport-token-streaming"><img src="images/ai-transport-token-streaming.png" alt="Token streaming" width="100%"></a>
<br><strong><a href="https://ably.com/examples/ai-transport-token-streaming">Token streaming</a></strong>
<br>Stream AI responses using the Ably AI Transport SDK.
<br><sub>Code: <a href="ai-transport-token-streaming/javascript">JavaScript</a> · <a href="ai-transport-token-streaming/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/ai-transport-use-chat"><img src="images/ai-transport-use-chat.png" alt="Vercel AI SDK useChat" width="100%"></a>
<br><strong><a href="https://ably.com/examples/ai-transport-use-chat">Vercel AI SDK useChat</a></strong>
<br>Stream AI responses into the Vercel AI SDK's useChat hook, and resume them after a reload.
<br><sub>Code: <a href="ai-transport-use-chat/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/ai-transport-openai"><img src="images/ai-transport-openai.png" alt="OpenAI Responses" width="100%"></a>
<br><strong><a href="https://ably.com/examples/ai-transport-openai">OpenAI Responses</a></strong>
<br>Stream the OpenAI Responses API's events to every client, and replay them after a reload.
<br><sub>Code: <a href="ai-transport-openai/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/ai-transport-anthropic"><img src="images/ai-transport-anthropic.png" alt="Anthropic Messages" width="100%"></a>
<br><strong><a href="https://ably.com/examples/ai-transport-anthropic">Anthropic Messages</a></strong>
<br>Stream the Anthropic Messages API's events to every client, and replay them after a reload.
<br><sub>Code: <a href="ai-transport-anthropic/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/ai-transport-ag-ui"><img src="images/ai-transport-ag-ui.png" alt="AG-UI" width="100%"></a>
<br><strong><a href="https://ably.com/examples/ai-transport-ag-ui">AG-UI</a></strong>
<br>Stream an AG-UI agent's runs to every client, and join a run in progress after a reload.
<br><sub>Code: <a href="ai-transport-ag-ui/react">React</a></sub>
</td>
<td width="33%"></td>
</tr>
</table>

## Pub/Sub

Publish and subscribe to messages on channels, and see who is connected. [Read the Pub/Sub docs](https://ably.com/docs/pub-sub).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-message-append"><img src="images/pub-sub-message-append.png" alt="Message append" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-message-append">Message append</a></strong>
<br>Append data to a single message so streamed text is one compacted entry in channel history.
<br><sub>Code: <a href="pub-sub-message-append/javascript">JavaScript</a> · <a href="pub-sub-message-append/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-channel-messages"><img src="images/pub-sub-channel-messages.png" alt="Channel messages" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-channel-messages">Channel messages</a></strong>
<br>Implement pub/sub messaging using channels.
<br><sub>Code: <a href="pub-sub-channel-messages/javascript">JavaScript</a> · <a href="pub-sub-channel-messages/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-channel-state"><img src="images/pub-sub-channel-state.png" alt="Channel state" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-channel-state">Channel state</a></strong>
<br>Monitor and react to channel state changes.
<br><sub>Code: <a href="pub-sub-channel-state/javascript">JavaScript</a> · <a href="pub-sub-channel-state/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-connection-state"><img src="images/pub-sub-connection-state.png" alt="Connection state" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-connection-state">Connection state</a></strong>
<br>Handle connection state changes in pub/sub applications.
<br><sub>Code: <a href="pub-sub-connection-state/javascript">JavaScript</a> · <a href="pub-sub-connection-state/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-history"><img src="images/pub-sub-history.png" alt="Message history" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-history">Message history</a></strong>
<br>Retrieve historical messages from channels.
<br><sub>Code: <a href="pub-sub-history/javascript">JavaScript</a> · <a href="pub-sub-history/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-message-encryption"><img src="images/pub-sub-message-encryption.png" alt="Message encryption" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-message-encryption">Message encryption</a></strong>
<br>Implement end-to-end encryption for pub/sub messages.
<br><sub>Code: <a href="pub-sub-message-encryption/javascript">JavaScript</a> · <a href="pub-sub-message-encryption/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-occupancy"><img src="images/pub-sub-occupancy.png" alt="Channel occupancy" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-occupancy">Channel occupancy</a></strong>
<br>Monitor the number of subscribers on a channel.
<br><sub>Code: <a href="pub-sub-occupancy/javascript">JavaScript</a> · <a href="pub-sub-occupancy/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-presence"><img src="images/pub-sub-presence.png" alt="Presence" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-presence">Presence</a></strong>
<br>Track presence of users on channels.
<br><sub>Code: <a href="pub-sub-presence/javascript">JavaScript</a> · <a href="pub-sub-presence/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-rewind"><img src="images/pub-sub-rewind.png" alt="Rewind" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-rewind">Rewind</a></strong>
<br>Specify where to start a channel attachment from.
<br><sub>Code: <a href="pub-sub-rewind/javascript">JavaScript</a> · <a href="pub-sub-rewind/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-message-annotations"><img src="images/pub-sub-message-annotations.png" alt="Message Annotations" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-message-annotations">Message Annotations</a></strong>
<br>Annotate pub/sub messages with additional data.
<br><sub>Code: <a href="pub-sub-message-annotations/javascript">JavaScript</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/pub-sub-live-voting"><img src="images/pub-sub-live-voting.png" alt="Live voting with annotations" width="100%"></a>
<br><strong><a href="https://ably.com/examples/pub-sub-live-voting">Live voting with annotations</a></strong>
<br>Run live polls and tally votes in realtime using message annotations.
<br><sub>Code: <a href="pub-sub-live-voting/javascript">JavaScript</a></sub>
</td>
<td width="33%"></td>
</tr>
</table>

## Chat

Build chat rooms with messages, reactions, typing indicators and presence. [Read the Chat docs](https://ably.com/docs/chat).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-presence"><img src="images/chat-presence.png" alt="Chat presence" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-presence">Chat presence</a></strong>
<br>Show online/offline status of users in a chat application.
<br><sub>Code: <a href="chat-presence/javascript">JavaScript</a> · <a href="chat-presence/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-room-history"><img src="images/chat-room-history.png" alt="Room history" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-room-history">Room history</a></strong>
<br>Display message history in chat rooms.
<br><sub>Code: <a href="chat-room-history/javascript">JavaScript</a> · <a href="chat-room-history/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-room-messages"><img src="images/chat-room-messages.png" alt="Chat messages" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-room-messages">Chat messages</a></strong>
<br>Implement realtime messaging in chat rooms.
<br><sub>Code: <a href="chat-room-messages/javascript">JavaScript</a> · <a href="chat-room-messages/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-room-reactions"><img src="images/chat-room-reactions.png" alt="Room reactions" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-room-reactions">Room reactions</a></strong>
<br>Send emoji reactions to messages in chat rooms.
<br><sub>Code: <a href="chat-room-reactions/javascript">JavaScript</a> · <a href="chat-room-reactions/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-typing-indicator"><img src="images/chat-typing-indicator.png" alt="Typing indicator" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-typing-indicator">Typing indicator</a></strong>
<br>Show when users are typing in a chat room.
<br><sub>Code: <a href="chat-typing-indicator/javascript">JavaScript</a> · <a href="chat-typing-indicator/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-ui-app"><img src="images/chat-ui-app.png" alt="Chat App Component" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-ui-app">Chat App Component</a></strong>
<br>Use the Chat UI Kit's App component to quickly add a functionality app.
<br><sub>Code: <a href="chat-ui-app/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-ui-chat-window"><img src="images/chat-ui-chat-window.png" alt="Chat Window Component" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-ui-chat-window">Chat Window Component</a></strong>
<br>Use the Chat UI Kit's Chat Window component to add a realtime chat window to your app.
<br><sub>Code: <a href="chat-ui-chat-window/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/chat-ui-sidebar"><img src="images/chat-ui-sidebar.png" alt="Chat Sidebar Component" width="100%"></a>
<br><strong><a href="https://ably.com/examples/chat-ui-sidebar">Chat Sidebar Component</a></strong>
<br>Use the Chat UI Kit's Sidebar component to add a sidebar for managing chat rooms.
<br><sub>Code: <a href="chat-ui-sidebar/react">React</a></sub>
</td>
<td width="33%"></td>
</tr>
</table>

## Spaces

Show who is in a collaborative app and what they are doing. [Read the Spaces docs](https://ably.com/docs/spaces).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/spaces-avatar-stack"><img src="images/spaces-avatar-stack.png" alt="Avatar stack" width="100%"></a>
<br><strong><a href="https://ably.com/examples/spaces-avatar-stack">Avatar stack</a></strong>
<br>Display stacked avatars for users in a space.
<br><sub>Code: <a href="spaces-avatar-stack/javascript">JavaScript</a> · <a href="spaces-avatar-stack/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/spaces-component-locking"><img src="images/spaces-component-locking.png" alt="Component locking" width="100%"></a>
<br><strong><a href="https://ably.com/examples/spaces-component-locking">Component locking</a></strong>
<br>Implement component-level locking in collaborative spaces.
<br><sub>Code: <a href="spaces-component-locking/javascript">JavaScript</a> · <a href="spaces-component-locking/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/spaces-live-cursors"><img src="images/spaces-live-cursors.png" alt="Live cursors" width="100%"></a>
<br><strong><a href="https://ably.com/examples/spaces-live-cursors">Live cursors</a></strong>
<br>Show realtime cursor positions of users in a space.
<br><sub>Code: <a href="spaces-live-cursors/javascript">JavaScript</a> · <a href="spaces-live-cursors/react">React</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/spaces-member-location"><img src="images/spaces-member-location.png" alt="Member location" width="100%"></a>
<br><strong><a href="https://ably.com/examples/spaces-member-location">Member location</a></strong>
<br>Track and display member locations within a space.
<br><sub>Code: <a href="spaces-member-location/javascript">JavaScript</a> · <a href="spaces-member-location/react">React</a></sub>
</td>
<td width="33%"></td>
<td width="33%"></td>
</tr>
</table>

## LiveObjects

Keep shared state in sync across every client. [Read the LiveObjects docs](https://ably.com/docs/liveobjects).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/liveobjects-canvas"><img src="images/liveobjects-canvas.png" alt="Collaborative canvas" width="100%"></a>
<br><strong><a href="https://ably.com/examples/liveobjects-canvas">Collaborative canvas</a></strong>
<br>Add, move and resize shapes on a shared canvas that stays synchronized across users in realtime.
<br><sub>Code: <a href="liveobjects-canvas/javascript">JavaScript</a> · <a href="liveobjects-canvas/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/liveobjects-live-counter"><img src="images/liveobjects-live-counter.png" alt="LiveCounter" width="100%"></a>
<br><strong><a href="https://ably.com/examples/liveobjects-live-counter">LiveCounter</a></strong>
<br>Use a synchronized numerical counter to track reactions or any numerical data in realtime.
<br><sub>Code: <a href="liveobjects-live-counter/javascript">JavaScript</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/liveobjects-live-map"><img src="images/liveobjects-live-map.png" alt="LiveMap" width="100%"></a>
<br><strong><a href="https://ably.com/examples/liveobjects-live-map">LiveMap</a></strong>
<br>Synchronize application state across users in realtime using a key/value data structure.
<br><sub>Code: <a href="liveobjects-live-map/javascript">JavaScript</a></sub>
</td>
</tr>
</table>

## Platform

Authenticate clients without putting your API key in the browser. [Read the authentication docs](https://ably.com/docs/auth).

<table>
<tr>
<td width="33%" valign="top">
<a href="https://ably.com/examples/auth-generate-jwt"><img src="images/auth-generate-jwt.png" alt="Generate JWT" width="100%"></a>
<br><strong><a href="https://ably.com/examples/auth-generate-jwt">Generate JWT</a></strong>
<br>Generate a JSON Web Token (JWT) for authenticating users.
<br><sub>Code: <a href="auth-generate-jwt/javascript">JavaScript</a> · <a href="auth-generate-jwt/react">React</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://ably.com/examples/auth-request-token"><img src="images/auth-request-token.png" alt="Request an Ably Token" width="100%"></a>
<br><strong><a href="https://ably.com/examples/auth-request-token">Request an Ably Token</a></strong>
<br>Request an Ably Token for authenticating users. JWTs are recommended for most use cases.
<br><sub>Code: <a href="auth-request-token/javascript">JavaScript</a> · <a href="auth-request-token/react">React</a></sub>
</td>
<td width="33%"></td>
</tr>
</table>

<!-- examples-list:end -->

## Run an example on your machine

You need Node.js 24 (24.22.3 or later), pnpm 10 and an Ably API key, which you can get by [signing up for a free account](https://ably.com/sign-up).

```sh
git clone https://github.com/ably/examples.git
cd examples
cp .env.example .env.local   # then set VITE_ABLY_KEY to your API key
pnpm install
pnpm run pub-sub-history-react
```

Each language folder has a README that explains its example, the Ably features it uses and how to run it.

## About this repository

This is a read-only copy of the examples on ably.com, updated automatically. To report a problem, [open an issue](https://github.com/ably/examples/issues/new) and include the example's URL. Pull requests aren't merged here, so describe any fix in the issue.

The examples are licensed under [Apache 2.0](LICENSE).
