# Ably examples

Runnable JavaScript and React examples of Ably Pub/Sub, Chat, Spaces, LiveObjects and AI Transport. Each one is also live, with its code, at [ably.com/examples](https://ably.com/examples).

> [!NOTE]
> ably/examples is a read-only mirror, updated automatically from the source of the Ably docs. To report a problem with an example, [open an issue](https://github.com/ably/examples/issues/new) and include the example's URL. Ably's docs team reviews them. Pull requests aren't merged here: code changes go to the source, `apps/docs/examples` in ably/website, which is private, so describe any fix in the issue.

## Run an example

You need Node.js 24, pnpm 10 and an [Ably API key](https://ably.com/sign-up).

```sh
git clone https://github.com/ably/examples.git
cd examples
mv .env.example .env.local   # then set VITE_ABLY_KEY to your API key
pnpm install
pnpm run pub-sub-history-react
```

Each example has a folder per language, and each folder's README explains the example and its run command: `pnpm run <example>-<language>`.
