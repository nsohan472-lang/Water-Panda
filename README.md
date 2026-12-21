# Panda

A free, playful water tracker. Your panda fills up with every sip you log.

It walks you through a short animated onboarding (units, first sip, smart reminders, goal calculator, how you feel, analysis) and lands on a home screen where you log water, tea, coffee, juice and more. Hit your goal and the panda celebrates.

No account, no payments. Your log is kept in your browser's local storage and never leaves the device.

## Run it locally

It is a static site with no build step. Serve the folder over HTTP (opening `index.html` from disk works, but the video clips fall back to still images there):

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

On a desktop browser the app shows inside a phone frame. At 500px wide or less it goes full screen.

Jump straight to a screen with a hash: `#welcome`, `#firstsip`, `#reminders`, `#goal`, `#feel`, `#analyzing`, `#home`.

## Project layout

| Path | What it is |
| --- | --- |
| `index.html` | Page shell and phone frame |
| `style.css` | All styles and CSS animations |
| `app.js` | Screens, router, state, drink logging, motion |
| `art.js` | Illustrations drawn in code (SVG) |
| `assets.js` | Panda artwork as data URIs |
| `assets/` | Panda artwork and app icons |
| `media/` | Panda animation clips (sipping, leaping, swimming) |

The clips are rendered on a green screen. `keyed()` in `app.js` removes the green on a canvas in real time, so the panda sits on top of each scene.

## Deploy

Deploys to Vercel as a static site: framework preset **Other**, no build command, output directory is the project root. `vercel.json` sets cache headers for `media/` and `assets/`.
