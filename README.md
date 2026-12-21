# CABAL: Reawakening v4.9 — Real GLB Warrior

## What's new
- Replaces the procedural player body with the supplied rigged male/female GLB base character.
- Loads `man-base-character-rigged.glb` or `woman-base-character-rigged.glb` according to the selected character gender.
- Uses the GLB skeleton hand bones (`RightHand`, `LeftHand`) as weapon attachment sockets.
- Plays the included `walk` and `run` animation clips while moving.
- Keeps the existing game movement, combat, equipment, save data and UI systems.

## Files
- `index.html` — current game build.
- `classic.html` — previous fallback build.
- `assets/characters/man-base-character-rigged.glb`
- `assets/characters/woman-base-character-rigged.glb`

## GitHub Pages update
Extract the ZIP. Open the `cabal_v49_work` folder and upload its contents (not the folder wrapper) to the root of the GitHub repository, replacing the old `index.html`, `classic.html`, and `README.md`. Upload the `assets` folder too, preserving its subfolders. Commit the changes and wait for GitHub Pages to deploy.

The GLB files are loaded from relative paths under `assets/characters/`, so the folder structure must be preserved.

## Validation
- GLB headers and glTF JSON metadata inspected.
- Both files contain one skinned mesh, one skin, and `walk`/`run` animation clips.
- JavaScript module syntax checked with Node.js.
- ZIP archive integrity checked.
- Not yet visually tested in a live browser or on an Android device.
