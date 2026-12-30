# One Little Leap

A desktop WebGL 2 greeting for 2027. [Play on GitHub Pages](https://achengren.github.io/happy_new_year_2027/).

Click to wake the sheep. Click again to jump during the countdown. After landing, drag and drop the sheep, hold and release to launch larger fireworks, or draw a fortune. Leave the scene open for a snowy visitor.

## Local preview

Run `python -m http.server 8080` in this directory and open http://localhost:8080/ in a WebGL 2 browser. No build step. GitHub Pages serves the root of main.

## Files and credits

- main.js handles the timeline, input and reactions. world.js builds the original character and clock. effects.js renders snow, fireworks and lettering and synthesizes sound effects.
- Three.js r180 (MIT), Fraunces and Nunito (OFL) are distributed locally with their licenses in assets. The winter backdrop was generated for this project with OpenAI image generation.
- Design studies include [Moments of Happiness](https://moments.epic.net/), [The Aviator](https://github.com/yakudoo/TheAviator), [Fireworks.js](https://github.com/crashmax-dev/fireworks-js) and [Eteru](https://github.com/SunneV/Eteru-ThreeJS-VFX).
