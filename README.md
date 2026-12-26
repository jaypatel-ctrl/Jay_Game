# Games to play with friends

https://jaypatel-ctrl.github.io/Jay_Game/

- `kite/`: kite fight, https://jaypatel-ctrl.github.io/Jay_Game/kite/
- `kite-3d/`: test version of the next, 3D kite game (see its README), https://jaypatel-ctrl.github.io/Jay_Game/kite-3d/
- `snow/`: Snow Fight 3D, with friends or computer players, https://jaypatel-ctrl.github.io/Jay_Game/snow/
- `Chhupo_Rustam/`: Chhupo Rustam word game, https://jaypatel-ctrl.github.io/Jay_Game/Chhupo_Rustam/
- `Kachuful/`: Kachuful (Judgement) card game, https://jaypatel-ctrl.github.io/Jay_Game/Kachuful/

`index.html` is the page that lists the games. It also forwards old Snow Fight invite links (`?room=1234`) to `snow/`.

Room codes have 6 random letters. In the kite, snow and Kachuful games the room maker can remove a player and lock the room, and phones connect directly, so players in one room could find each other's IP address. Each page's `Content-Security-Policy` lists the only servers it may contact.
