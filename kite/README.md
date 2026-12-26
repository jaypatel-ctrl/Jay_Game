# પોળની ઉત્તરાયણ (kite fight)

https://jaypatel-ctrl.github.io/Jay_Game/kite/

You stand on a terrace and hold the string. The view turns with your kite. Drag anywhere to steer, hold ખેંચ to pull, hold ઢીલ to give line (computer: arrow keys, space, shift).

- `index.html`: the page and its menus.
- `view.js`: the first-person camera, the city, and all drawing.
- `game.js`: flying, controls, sound, and the one-player mode against 1 to 5 computer kites (`LEVELS` sets how hard they are).
- `day.webp`, `night.webp`: the city, made for this game with Blender (`art/`). 180 degrees wide, from 70 above to 45 below eye level.
- `online.js`: online rooms for up to 6 phones. Phones connect directly with WebRTC. The free public PeerJS service introduces them and has no uptime promise. The room maker's phone judges the round, so it has to keep the game open.
- `peerjs-1.5.5.min.js`: [PeerJS](https://github.com/peers/peerjs), MIT licence in `peerjs-LICENSE.txt`.

Raise `?v=` in `index.html` when a script changes.

To make the city again: `pip install bpy==5.2.6 OpenEXR scipy pillow`, then in `art/` run `python city.py day 48 4096`, `python grade.py day`, the same for `night`, and save the PNGs as WebP, quality 80. `crowd.json` then holds the numbers for `ROOFS` in `view.js`.
