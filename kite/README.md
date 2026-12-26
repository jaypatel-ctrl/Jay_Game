# પોળની ઉત્તરાયણ (kite fight)

https://jaypatel-ctrl.github.io/Jay_Game/kite/

- `index.html`: the game, its drawing, and the one-player mode against 1 to 5 computer kites (`LEVELS` sets how hard they are).
- `online.js`: online rooms for up to 6 phones. Phones connect directly with WebRTC. The free public PeerJS service introduces them and has no uptime promise. The room maker's phone judges the round, so it has to keep the game open.
- `peerjs-1.5.5.min.js`: [PeerJS](https://github.com/peers/peerjs), MIT licence in `peerjs-LICENSE.txt`.
