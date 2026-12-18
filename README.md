# Neon Archipelago: Courier of the Rising Tide

Original browser game built new for the Starfield Labs Ultimate AI Game Hackathon (build window 30 Nov 2026 – 31 Jan 2027).

## Play
Open `index.html` in any modern browser (or the GitHub Pages link). Move with WASD / arrow keys / touch-drag. Pick up cargo at the glowing harbour, deliver to the marked harbour, avoid patrol boats, press E near a harbour to talk.

## In-game AI
- Harbour-master memory: tracks deliveries, collisions and speed; classifies play style (newcomer / swift / careful / reckless).
- Procedural missions: destination, cargo, reward and patrol count adapt to your style.
- NPC dialogue reacts to your style; patrol boats use seek + wander + separation steering.

## Architecture
Zero-dependency HTML5 Canvas + vanilla JavaScript. Pure logic functions (`classifyStyle`, `makeMission`, `dialogueFor`) are unit-tested in `tests/game-logic.test.js` (`node tests/game-logic.test.js`).

## AI tools/models used (disclosure)
- Muse (Meta AI assistant): game concept design, all HTML/CSS/JavaScript code writing and debugging, NPC dialogue lines, submission text and video script drafting.
- No external AI APIs at runtime, no generated images, no third-party assets or IP. All visuals are code-drawn.
- Human entrant: reviewed, play-tested and submitted the project.
