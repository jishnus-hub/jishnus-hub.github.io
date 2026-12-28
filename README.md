# Jishnu S — interactive portfolio

A static site for GitHub Pages. All artwork, models, typography, and interactions run locally in the browser. No package installation, API keys, build step, or WebGL context required.

## Preview

Run `python -m http.server 8000` in this directory, then open http://localhost:8000. GitHub Pages can serve this directory directly from the root of the publishing branch.

## Explore

- Drag the robot to turn its head. Click, tap, or press Enter on it to wave and reveal the planetary visor.
- Filter projects by discipline. Open any project and use Next project to cycle through the case studies. Escape closes the dialog.
- Skill Runner uses Space, Up, or a sustained touch to climb. Release to descend. Center the plane in eight rings with three lives. P or Escape pauses the game.
- Twin Match uses a shuffled deck of twelve cards. Match two identical subjects to reveal a portfolio fact.

## Edit

| File | Contents |
| --- | --- |
| index.html | Navigation, copy, education, credentials, contact details and semantic structure |
| style.css | Responsive layout, colors, motion settings and 3D card transitions |
| studio.js | Scroll reveals, visibility-aware animation loop, local transforms, projection and drawing |
| robot.js | Joint hierarchy, pointer input, cel shading and visor cutaway |
| work.js | Project data, illustrations, filters and dialog |
| play.js | Aircraft geometry, flight physics, collision checks and matching game |
| assets | Original icon and locally hosted Plus Jakarta Sans under the SIL Open Font License |

The renderer projects 3D points onto Canvas 2D. Project art illustrates the concepts and does not contain client screenshots. The reduced-motion preference disables scroll and idle motion while preserving actions needed for gameplay.
