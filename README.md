# Whispering Island — Asset Based Creation

An interactive 3D island exploration prototype for NMED 3203, built by interpreting and combining the supplied Interaction Island assets.

## Controls
- **W / S:** move forward / backward relative to the camera.
- **A / D:** move left / right relative to the camera.
- **Drag:** orbit the camera around the player.
- **E:** talk to a nearby island character.
- **Escape:** close a dialogue or the field journal.
- **Island clock:** use the tide slider to change the time and water state.

The movement basis is calculated from the camera's horizontal viewing direction: W follows the direction the camera faces, S reverses it, D moves to screen-right and A to screen-left.

## Supplied assets used
The original supplied pack is preserved in `assets/original-pack/` and its content is used by the runtime:
- Six supplied character PNGs: Owl, Towner/Rabbit, Bear, Mushroom, Snowman and Frog.
- Six original character JSON recipes.
- The original Bandstand, Owl Forest and Beach place recipes. Their primitive parts are interpreted into Three.js geometry in the scene.
- The original `Pazarlık Adacığı` island plan, including its coast outline, zones, paths, hills and item placements.
- Original Im Fell English font files, stylesheet and OFL licence.

The six character PNGs are copied to `assets/characters/` for direct runtime loading. The JSON recipes are fetched from `assets/original-pack/` using relative paths, so the project works inside its GitHub Pages subfolder.

## Premise and design decision
**Asset Based.** The island's supplied characters, three place recipes and Pazarlık Adacığı plan are combined into one explorable story world. The player restores a quiet island signal by meeting its inhabitants and collecting fragments of a shared message.

## AI use
ChatGPT was used to help interpret the supplied JSON recipes, implement the Three.js scene assembly, debug camera-relative movement and prepare documentation. The movement mapping was revised so W/S follow/reverse the camera's viewing direction and A/D move screen-left/right. The final published build should still be tested in a browser on both desktop and mobile before submission.

## Credits
“Interactive Media Applications lab., Mert Seven, PhD”. The included Im Fell English font is distributed under the Open Font License; see `assets/original-pack/fonts/licenses/imfellenglish-OFL.txt`. Three.js is used under its MIT licence.


### Local preview
The JSON recipes are bundled in `assets/recipes.js`, so the page can be previewed by opening `index.html` directly. GitHub Pages uses the same bundled recipes. Keep the `assets` folder beside `index.html`.


### Character asset implementation
The six supplied character PNGs are retained for the journal and dialogue portraits. Their matching original JSON character recipes are bundled in `assets/recipes.js` and used to construct individual low-poly 3D character models in the playable island scene. The playable explorer is based on the supplied Towner/Rabbit design.
