# A Tiny Winter Tale

A desktop WebGL 2 greeting for 2027. [Play on GitHub Pages](https://achengren.github.io/happy_new_year_2027/).

Wake the sheep with a click. Click while exploring or click the sheep in free look to pet it. It turns, walks to the tree, steps back and jumps to ring the bell with its head. The camera follows the fireworks, then returns to the village. Click the sky to launch more fireworks.

## Exploring the village

- The wake gesture requests mouse capture. Look around by moving the mouse. Tab switches modes, and Escape releases the pointer. If capture is unavailable, drag to look around and click the snow to walk.
- WASD or arrows move relative to the camera. Hold Shift to run, press Space to jump. Scroll to zoom and press R to center the view.
- You can take over the first walk. After four idle seconds the sheep resumes its search. After the show there is no automatic return.
- E walks to the bell. M opens the village map. C opens the closet. Close a panel and click Explore or press Tab to recapture the mouse.
- Movement is bounded to a clearing with radius 20. Routes and camera clearance use simplified footprints. Terrain heights follow the snow mesh.

Dress Up pauses the walk for a close-up fitting. Combine four headwear choices, three eyewear choices, eight matching colors and three scarf patterns. Spin previews the back, Surprise me rolls a new look and Reset restores the original red scarf. Choices are saved in the current browser. Press Escape or Done to return.

## Local preview

Run `python -m http.server 8080` in this directory and open http://localhost:8080/ in a WebGL 2 browser. No build step. GitHub Pages serves the root of main.

## Offline edition

[Open the standalone game](https://achengren.github.io/happy_new_year_2027/dist/2027.html) or save `dist/2027.html` and open it directly in Chrome or Edge. Run `python tools/build.py` from the repository root to rebuild it after changing the source. The packer uses only the Python 3 standard library.

## Project layout

- [index.html](index.html) starts the game and displays the loading screen.
- [stories/](stories/) contains chapter settings. Edit [winter.js](stories/winter.js) to change the greeting and firework cues.
- [src/](src/) contains game logic, scene rendering, audio and styles. Start with [main.js](src/main.js).
- [assets/](assets/) groups audio, fonts, Three.js and concept art. Licenses stay alongside their files.
- Local test scripts, screenshots and audio drafts live under `.local/` and stay out of GitHub Pages.

## Runtime

The loading screen follows module loading, village generation, font readiness and the first render. Its progress bar marks stages, not downloaded bytes. paths.js handles routing, explore.js controls the two input modes, and scarf.js simulates two flexible scarf ends.

The first chapter lives in stories/winter.js. It defines the bell approach point, greeting and firework cues. No personal photos or dates are included.

## Files and credits

- Fireworks audio by [bb_sound_records](https://freesound.org/people/bb_sound_records/sounds/840759/), *Fireworks_Deep_Sub_Blast_With_Crackling_Fall_And_Whistler.wav*, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Excerpts trimmed and transcoded to stereo MP3, layered with gain, speed and pan adjustments in game.

- main.js handles the timeline, input and reactions. world.js builds the original character and bell. effects.js renders snow, fireworks and lettering and synthesizes sound effects.
- Three.js r180 (MIT), Fraunces and Nunito (OFL) are distributed locally with their licenses in assets. The original generated landscape is kept as a concept reference. village.js constructs the terrain, cabins, lanterns, forest and ridges in 3D. The sky, snow overlay and fireworks use CSS and Canvas.
- Design studies include [Moments of Happiness](https://moments.epic.net/), [The Aviator](https://github.com/yakudoo/TheAviator), [Fireworks.js](https://github.com/crashmax-dev/fireworks-js), [Advent Calendar 3D](https://github.com/Veba-n/advent-calendar-3d) and [Eteru](https://github.com/SunneV/Eteru-ThreeJS-VFX).
