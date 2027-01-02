# બરફનો ઘાટ

https://jaypatel-ctrl.github.io/Jay_Game/car/

A 3D drive up a 3 km mountain road, in five locations (Manali, Gulmarg, Saputara, Ladakh, Sela Pass). Snow or rain takes the grip away and the car slides. Reaching the hotel at the top leads to the next location; all are open from the start. One player, no sign-in.

`index.html` is the whole game in one file. **Do not edit it**: change `src/`, raise `src/version.txt`, and run `npm i --no-save three@0.188.0 esbuild && node build.mjs` here. `node drive.test.mjs` drives the whole road without a screen.

- `src/places.js`: the locations: shape of the mountain, weather along the way, colours, trees. Add one here and run the test.
- `src/track.js`: the mountain, the road, and how much snow, darkness, ice (`ICE`) and grip (`grip`) there is at each metre.
- `src/drive.js`: the car. Each axle can push only as hard as the road grips it, so too much gas, a hard brake or a fast bend makes it slide. Also oncoming traffic, damage, falling off, and the driver used by the tests and behind the menu. `help` is .75 for સહેલું and .1 for અસલી.
- `src/world.js`, `src/models.js`, `src/look.js`: scenery, vehicles and painted surfaces, all made in code. The car is our own design. `look` in `world.js` hides what the fog hides and draws distant trees simply.
- `src/sound.js`: engine, tyres, and the radio. The four songs are our own, written as sargam in `SONGS`. Players can add songs from their phone; those stay in that browser (IndexedDB) and are never sent anywhere. Do not add film songs here: they are copyrighted.
- Jay's wish (29 December): no messages over the road. A slide shows on the steering wheel, a hit on the car's bar.
- `src/main.js`: weather, camera, touch, menus. If the phone is slow the picture gets simpler by itself. Open with `#test` to get `window.test`.
- `src/boot.js`, `src/safe.js`: stars, best times and choices are saved encrypted (AES-256-GCM, key made and kept by the browser). Songs that players add are kept as they are.
