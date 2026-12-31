# A Tiny Winter Tale

A desktop WebGL 2 greeting for 2027. [Play on GitHub Pages](https://achengren.github.io/happy_new_year_2027/).

Click the sleeping sheep once. It wakes up, looks around, follows the snow to a bell, and pulls the cord. The camera follows the fireworks into the sky and returns to the snow. Click the sky for more fireworks or use Replay to start over.

Click the snow or use WASD or the arrow keys to take control. After four idle seconds on the first walk, the sheep resumes looking for the bell. After the fireworks you can keep exploring the clearing. Click the bell to play the sequence again.

Drag to orbit 360 degrees, drag vertically to raise or lower the camera, and scroll to zoom. Press R or click the compass to restore the original view. The camera returns automatically for the bell and fireworks.

Dress Up pauses the walk for a close-up fitting. Combine four headwear choices, three eyewear choices, eight matching colors and three scarf patterns. Spin previews the back, Surprise me rolls a new look and Reset restores the original red scarf. Choices are saved in the current browser. Press Escape or Done to return.

## Local preview

Run `python -m http.server 8080` in this directory and open http://localhost:8080/ in a WebGL 2 browser. No build step. GitHub Pages serves the root of main.

## Files and credits

- main.js handles the timeline, input and reactions. world.js builds the original character and bell. effects.js renders snow, fireworks and lettering and synthesizes sound effects.
- Three.js r180 (MIT), Fraunces and Nunito (OFL) are distributed locally with their licenses in assets. The original generated landscape is kept as a concept reference. village.js constructs the terrain, cabins, lanterns, forest and ridges in 3D. The sky, snow overlay and fireworks use CSS and Canvas.
- Design studies include [Moments of Happiness](https://moments.epic.net/), [The Aviator](https://github.com/yakudoo/TheAviator), [Fireworks.js](https://github.com/crashmax-dev/fireworks-js), [Advent Calendar 3D](https://github.com/Veba-n/advent-calendar-3d) and [Eteru](https://github.com/SunneV/Eteru-ThreeJS-VFX).
