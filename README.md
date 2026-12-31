# Snap-Delete-Photo-gallery

[Try the interactive gallery](https://photo-snap-demo-8k2m.vastmockingbird64.chatgpt.site/)

An iOS-inspired photo gallery with an animated delete and Undo interaction. The gold gauntlet scatters photos into particles. The red gauntlet brings them back.

## Try it

- Open any photo, tap the trash icon and confirm **Delete Photo**.
- For a group, tap **Select**, tap or drag across several photos, then tap the trash icon and confirm.
- Tap **Undo** in the floating bar to restore the photos in their original positions.

The gallery uses 54 sample items. Deletion affects only the current session. Reloading resets the gallery. The prototype respects the device's reduced motion preference.

## Run or embed

Open `index.html` in a modern browser. It contains the images, font, styles and scripts, so no installation or server is required.

For a portfolio, copy `index.html` into a directory such as `/photo-snap/` on your site and link to it from your project page.

## Edit and rebuild

Run `node build.mjs` from the repository root to regenerate `index.html`. The build uses only Node.js built-in modules.

| File | Purpose |
| --- | --- |
| `template.html` and `photos.css` | Gallery layout, controls and responsive styling |
| `library.js` | Browsing, selection, gestures and confirmation |
| `motion.js` | Particle animation, deletion and Undo |
| `hands.js` | Gauntlet movement, finger animation and lighting |
| `frost.js` | Progressive blur behind the header |
| `assets/` | Photos, controls, gauntlet art and the Inter font with its license |

## Test

With Python Playwright installed and Chromium at `/usr/bin/chromium`, run `python verify.py` to test image loading, both animation directions, single and multiple selection, and reduced motion.
