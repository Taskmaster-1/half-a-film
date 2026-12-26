# Half a Film

![Frames from a finished film, made from two drawings](shots/4-exported-video-frames.jpg)

Two people each draw one character in 30 seconds without seeing the other's. Each picks one thing it does. The two meet in a ten-second film.

## Run it

    bun server.js

From this folder, with Bun 1.3 or later. Open http://localhost:5304. Nothing needs installing to run it. By default it only listens on this computer. To let a phone on the same Wi-Fi join, start it with `HOST=0.0.0.0` and share the link using this computer's network address. On a plain `http` network address, browsers may refuse to make the video or copy the link; those need `https`.

## How it works

- `public/rig.js` turns the strokes into a silhouette, thins it to a skeleton, and finds legs, arms, head, tail and eyes. If there are none, it is a bendable one-piece puppet and gets two ink eyes.
- `public/actor.js` bends the drawn lines themselves, so the ink stays sharp.
- `public/acts.js` holds eight actions, and how the other one takes each of them. `public/film.js` holds six places.
- In every film the two end up doing each other's action. That is what makes any pair make sense.
- `public/export.js` renders every frame and the sound offline: 1080 x 1350, 24 frames a second, H.264 and AAC in an MP4. A browser without those writes WebM instead (not tested).
- `server.js` holds both halves and sends neither until both are in.

## What does not work, or not well

- On real people's quick sketches (320 from Quick, Draw!), legs are rarely found: 37 of the 200 angels, yoga poses, cats, dogs and birds (18%). The rest move as one piece, or with loose limbs. Added eyes sometimes land in the wrong place.
- Only one pen, no colour choice, Latin letters only in the title font.
- Rooms live in memory: restarting the server ends unfinished films.
- Six places and fixed captions. Repeat viewers will learn the jokes.

## Playing with strangers (not built)

It would need: a check on every drawing and name before anyone else sees it (people will draw genitals and slurs in the first hour), a person to review what the check is unsure of, report and block buttons, limits per device, an age rule, a way to remove a film and its data, and a waiting queue that has enough people in it. The film also gives offensive drawings a stage and a download button, so this is the expensive part of the idea, not an add-on.

## Checks

    npm install                                  # only for the tests
    node test/e2e.mjs                            # two browser contexts, leaving, empty, slow line, keyboard
    node test/sweep.mjs                          # all 384 scene and action combinations
    node test/slow-cpu.mjs                       # playback with the processor slowed on purpose
    node test/rigcheck.mjs                       # what the rig finds in each drawing
    swiftc -O test/check-video.swift -o /tmp/check && /tmp/check test/out test/out/*.mp4

Run `npx playwright-core install chromium` first, or set `CHROMIUM` to a browser you already have. `node test/e2e.mjs pairs` or `edges` runs one part. Set `PORT` to run parts side by side.

Last run, on a quiet Mac: all passed. An earlier run failed once, when a friend's scene change took more than 4 seconds; the machine was overloaded at the time. On a quiet machine it takes 1 to 56 ms.

## Sources and licences

| What | Where | Source | Licence |
|---|---|---|---|
| IM Fell DW Pica, regular and italic, by Igino Marini | `public/fonts/` | npm `@fontsource/im-fell-dw-pica` 6.0.0 | SIL Open Font License 1.1, copy in `public/fonts/OFL.txt` |
| mediabunny 1.25.0, writes the video file, unmodified | `public/vendor/mediabunny.mjs` | npm `mediabunny` | MPL 2.0, copy in `public/vendor/LICENSE-mediabunny.txt` |
| 320 sketches, tests only, never shown in the app | `test/quickdraw/` | Google's Quick, Draw! Dataset, first 40 of eight categories; country, time and ID fields removed | CC BY 4.0 |
| playwright-core 1.57.0, tests only, not bundled | `node_modules/` | npm | Apache 2.0 |

The code in this folder is MIT licensed (`LICENSE`), except the third-party files above.

The sample drawings, painted places, paper, music and sound effects are made by the code in this folder.
