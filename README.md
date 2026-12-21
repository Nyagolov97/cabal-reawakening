# CABAL: Reawakening v5.0 – Real GLB Warrior

## Какво е новото
- Добавени са оригиналните предоставени GLB модели за мъжки и женски персонаж в `assets/characters/`.
- Зареждане чрез Three.js GLTFLoader.
- Използване на реалния скелет и клиповете walk/run от GLB.
- Добавени са костно-закачени метални бронирани елементи за Warrior.
- Оръжията се закрепват към реалните LeftHand/RightHand кости.
- При неуспешно зареждане остава процедурният резервен персонаж.

## GitHub Pages
Качи съдържанието на тази папка в root на repository, включително цялата папка `assets/characters/`. Не качвай само HTML файловете.

## Бележки и ограничения
Това е първа интеграция на предоставените rigged GLB тела. Бронята е процедурно изградена в Three.js и все още не е отделен професионално текстуриран armor asset. GLB моделите съдържат walk/run клипове; няма в тях idle/attack/death клипове. Необходимо е браузърно визуално тестване на Android и PC, особено на ориентацията, мащаба и позицията на бронята/оръжията.


## v5.1 – Real GLB Warrior integration
- Adds the user-provided male and female rigged GLB character files under `assets/characters/`.
- Loads the matching GLB according to the selected character gender using Three.js GLTFLoader.
- Uses the imported walk/run animation clips where available.
- Keeps the existing game systems and procedural fallback if model loading fails.
- Requires the `assets/characters/` folder to be uploaded with the HTML files to the GitHub Pages repository root.


## v5.2 – imported model visibility fix
- Fixes the previous overlap: all procedural body/face meshes are hidden after the GLB character loads.
- Keeps equipment meshes visible and reattaches top-level gear props to the imported left/right hand bones.
- This addresses the capsule-like procedural body remaining visible over the real character.


## v5.3 – GLB character lifecycle and duplicate-body fix
- Hides all old procedural body children while preserving only explicit gear roots.
- Stops the imported walk/run clips from auto-playing while the character is idle.
- Reloads the correct male/female GLB after every character/class rebuild.
- Stops the previous mixer and uses a load token to prevent stale asynchronous GLB loads from attaching to a newly rebuilt player.


## v5.4 – character scale and camera framing
- Normalizes both male and female imported characters to 1.85 world units tall.
- Lowers the third-person camera offset and look-at point to frame the shorter character correctly.
- Keeps the imported character grounded at floor level.


## v5.5 – character scale and idle locomotion fix
- Reduced normalized character height to 1.45 game units and reframed the third-person camera.
- Stops walk/run clips immediately when joystick/keyboard movement stops.
- Captures and restores the imported skeleton's bind pose while idle, preventing continued locomotion at rest.
- The supplied GLB assets are unchanged and are intentionally excluded from this ZIP; keep the existing `assets/characters/` folder in GitHub.


## v5.6 – Arctic Wolf enemy prototype
- Adds the supplied rigged Arctic Wolf GLB under `assets/creatures/arctic-wolf-rigged.glb`.
- Replaces the old primitive enemy appearance with the wolf model, retaining a temporary fallback while the asset loads.
- Normalizes wolf height to about 0.92 game units for a natural animal scale.
- Uses idle, run, and death animation clips; enemies run toward the player and return to idle at attack distance.
- Existing `assets/characters/` files are unchanged and are not included in this package.


## v5.7 – character proportions, idle motion, and wolf update
- Reduced imported player model height to 1.05 world units and reframed the third-person camera.
- Uses double-sided materials for imported character meshes to reduce missing surfaces caused by inconsistent face winding.
- Replaces the frozen standing pose with subtle procedural idle breathing/sway; walk/run remain input-driven.
- Fixes a missing brace in the v5.6 enemy update loop that prevented the module from parsing.
- Keeps the existing GLB assets. The ZIP includes only the newly added wolf asset under assets/creatures; keep assets/characters unchanged in GitHub.


## v5.8 – remove the extra legacy character
- Completely removes the old procedural player hierarchy when the imported GLB finishes loading.
- Also removes old procedural armor/gear meshes that were mistakenly preserved as `gearVisual` and could appear as the green capsule/second body.
- Leaves the imported male/female GLB as the only visible character.
- No assets were changed; keep the existing `assets/characters/` and `assets/creatures/` folders in GitHub.
