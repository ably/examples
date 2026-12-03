# Live examples

This directory contains all of the examples we offer in our documentation with code sandbox.

## Examples that use the camera, microphone or location

ably.com sends a `Permissions-Policy` that turns these features off, so an example that needs one is blocked
until its page allows it. Add the example's slug to `EXAMPLE_FEATURES` in
`apps/website/app/middlewares/permissions_policy_header.rb`, listing the features it uses, for example
`'chat-video-room' => %i[camera microphone]`. Only that example's page is loosened, and only for the
Sandpack frame. The frame itself already asks for these features, so nothing changes in `ExamplesRenderer`.
The features the frame asks for are accelerometer, camera, geolocation, gyroscope, hid, microphone and midi;
a spec rejects any other name.
