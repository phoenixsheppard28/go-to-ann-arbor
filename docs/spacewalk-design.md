# Orbit and spacewalk mode

## Intent

Add a sixth travel mode that lets the player see Ann Arbor from above and take a tethered spacewalk. The spacewalk shows a complete 3D Earth. Both views use the game's existing 3D style.

## Player experience

1. Select **Orbit** from the travel controls. The camera rises above the existing 3D city and looks toward Ann Arbor. The player can rotate the view and zoom within a useful range.
2. Select **Spacewalk**. The game changes to a space scene with a 3D Earth, a small craft, an astronaut, and a visible tether. The camera follows the astronaut and keeps Earth in view.
3. Use the movement controls to fire the jetpack in three dimensions. The astronaut slows when thrust stops. The tether limits travel to a set distance from the craft.
4. Select **Return to craft** or reel in the tether. The astronaut returns to the craft. Select **Return to city** to restore the previous travel mode and location.

The Orbit button is the sixth travel choice. Spacewalk is a state inside Orbit mode, so the player does not need a seventh travel button.

## World and visuals

The orbit view renders the current city scene from a high camera. It does not claim to show satellite photographs. The view needs enough range to show Ann Arbor without exposing missing terrain or severe detail loss.

The spacewalk uses a separate Three.js scene. A textured sphere represents the full Earth. A second sphere or shader shows clouds and atmosphere. Directional light creates a day side and a night side. Stars provide depth. The Earth rotates slowly. A small craft anchors the tether. The astronaut and tether use simple 3D geometry that matches the game's visual style.

The space scene uses a display scale. It does not use real orbital distance or Earth size. Ann Arbor appears at the correct approximate place on the globe when the scene starts. The craft remains in the foreground, so the player can see both the astronaut and the whole Earth.

## Game connections and state

- `Web/index.html` adds the Orbit control and the spacewalk controls.
- `Web/js/main.js` connects mode selection, input, the HUD, scene changes, save data, and the return path.
- `Web/js/cameras.js` adds the high city view. The space scene has its own camera.
- A new space module owns the Earth, craft, astronaut, tether, and jetpack movement.
- The game stores the previous travel mode and city position before Orbit starts. It stores the current phase, astronaut offset, and camera orientation while Orbit is active.

The space module stops city updates while the space scene is active. It restores the previous city view when the player returns. The design must account for keyboard, touch, and gamepad input.

## Controls and feedback

The HUD names the current phase: **Orbit view** or **Spacewalk**. During the walk, it shows tether distance, tether limit, and a clear return action. The astronaut stops at the tether limit. A visual and sound cue marks the limit. The player can always return to the craft without precise movement.

## Scope and success

First, make Orbit selection show a stable, useful view of the existing city. Next, add a 3D Earth scene with a craft and a return path. Then add the astronaut, jetpack, tether, and HUD feedback.

The feature succeeds when a player can enter Orbit, start a spacewalk, see the entire 3D Earth, move within the tether limit, and return to the same city location. Existing travel modes still work after the return.

The first version excludes a photo-based satellite map, real orbital physics, travel around the whole Earth, and multiplayer spacewalks.

## Design choice

Two approaches were considered. One scene could scale the city up to a planet, but the city only covers one region. A separate space scene gives a complete Earth and simpler camera control. The design uses the separate scene and keeps the city view in the current scene.
