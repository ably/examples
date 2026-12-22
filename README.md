# Ably examples

> [!IMPORTANT]
> Preview. This is a snapshot taken on 22 December 2026 to show what this repository will hold. It is not updated automatically yet, and it will be replaced by the mirror described below.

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

## For Ably staff

This folder is `apps/docs/examples` in ably/website. Every merge to main that changes it is pushed to ably/examples by `.github/workflows/examples-mirror.yml`, and a daily run checks the two still match. Never commit to ably/examples directly. Its issues belong to the docs team, who take them into their Jira. To add an example, use the `add-example` skill, which runs `bin/new-example.ts`.

### Examples that use the camera, microphone or location

ably.com sends a `Permissions-Policy` that turns these features off, so an example that needs one is blocked
until its page allows it. Add the example's slug to `EXAMPLE_FEATURES` in
`apps/website/app/middlewares/permissions_policy_header.rb`, listing the features it uses, for example
`'chat-video-room' => %i[camera microphone]`. Only that example's page is loosened, and only for the
Sandpack frame. The frame itself already asks for these features, so nothing changes in `ExamplesRenderer`.
The features the frame asks for are accelerometer, camera, geolocation, gyroscope, hid, microphone and midi;
a spec rejects any other name.
