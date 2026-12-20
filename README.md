# Whispering Island 

## Controls
- **W / S:** move forward / backward relative to the camera.
- **A / D:** move left / right relative to the camera.
- **Drag:** orbit the camera around the player.
- **E:** talk to a nearby island character.
- **Escape:** close a dialogue or the field journal.
- **Island clock:** use the tide slider to change the time and water state.
  

## Premise and design decision
**Asset Based.** The island's supplied characters, three place recipes and Pazarlık Adacığı plan are combined into one explorable story world. The player restores a quiet island signal by meeting its inhabitants and collecting fragments of a shared message.

## AI use
ChatGPT was used to help interpret the supplied JSON recipes, implement the Three.js scene assembly, debug camera-relative movement and prepare documentation. The movement mapping was revised so W/S follow/reverse the camera's viewing direction and A/D move screen-left/right. 


### Character asset implementation
The six supplied character PNGs are retained for the journal and dialogue portraits. Their matching original JSON character recipes are bundled in `assets/recipes.js` and used to construct individual low-poly 3D character models in the playable island scene. The playable explorer is based on the supplied Towner/Rabbit design.
