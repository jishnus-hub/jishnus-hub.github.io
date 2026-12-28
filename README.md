# Jishnu S — interactive portfolio

A static site for GitHub Pages. All artwork, models, typography, and interactions run locally in the browser. No package installation, API keys, build step, or WebGL context required.

## Preview

Run `python -m http.server 8000` in this directory, then open http://localhost:8000. GitHub Pages can serve this directory directly from the root of the publishing branch.

## Explore

- Drag the robot to turn its head. Click, tap, or press Enter on it to wave and reveal the planetary visor.
- Pick light or dark mode. The motion switch can override a browser’s reduced-motion setting. Preferences stay in this browser.
- Move the mouse toward either edge to scroll through projects. The centre steadies the cards. Drag, swipe, arrow keys, dots and autoplay also work. Filter by discipline and open a case study. Escape closes the dialog.
- In About, double-click or double-tap the picker to fold it into a box. Click or tap once to unfold. Enter, Space and the caption button also toggle the case.
- Skill Runner uses mouse movement, touch-drag or arrow keys. The plane trails your input slightly. Collect eight rings and avoid or shoot balloons. After rings 2, 4 and 6, align the plane with the moving bullseye and click, press Space or tap Fire. A gate costs one life if it reaches you and must be cleared to continue. P or Escape pauses. Sound starts on a user gesture and can be muted.
- Robot builder offers five presets, five coordinated palettes and five choices for each of five parts. A new preset, colour swatch or shuffle instantly updates the whole site in both light and dark mode. Try Wave, Jump, Dance or Move. Use on homepage saves this browser’s robot. Reset restores the original.

## Edit

| File | Contents |
| --- | --- |
| index.html | Navigation, copy, education, credentials, contact details and semantic structure |
| style.css | Responsive layout, colors, motion settings and carousel layout |
| studio.js | Scroll reveals, visibility-aware animation loop, local transforms, projection and drawing |
| robot.js | Joint hierarchy, pointer input, cel shading and visor cutaway |
| picker.js | Folding picker, joint animation and box controls |
| work.js | Project data, illustrations, infinite carousel, filters and dialog |
| play.js | Aircraft geometry, flight physics, collision checks, sound and particle effects |
| builder.js | Assembled robot, face styles, poses and local preferences |
| assets | Original game music, sound effects, icon and locally hosted Plus Jakarta Sans under the SIL Open Font License |

The renderer projects 3D points onto Canvas 2D. Project art illustrates the concepts and does not contain client screenshots. The reduced-motion preference disables scroll and idle motion while preserving actions needed for gameplay.
