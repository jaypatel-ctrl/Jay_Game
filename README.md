# Games to play with friends

https://jaypatel-ctrl.github.io/Jay_Game/

- `kite/`: 3D kite fight, with friends online or computer players, https://jaypatel-ctrl.github.io/Jay_Game/kite/
- `kite-3d/`: only sends old links on to `kite/`. Its `version.txt` must stay: it makes phones with an old copy load the new address
- `snow/`: Snow Fight 3D, with friends or computer players, https://jaypatel-ctrl.github.io/Jay_Game/snow/
- `car/`: drive a car up a snowy mountain road, 1 player, https://jaypatel-ctrl.github.io/Jay_Game/car/
- `Chhupo_Rustam/`: Chhupo Rustam word game, https://jaypatel-ctrl.github.io/Jay_Game/Chhupo_Rustam/
- `Kachuful/`: Kachuful (Judgement) card game, https://jaypatel-ctrl.github.io/Jay_Game/Kachuful/
- `Mann_ni_Vaat/`: Mann ni Vaat, a yes/no guessing game for 2 players, https://jaypatel-ctrl.github.io/Jay_Game/Mann_ni_Vaat/
- `english/`: Bolu English, learn English through Gujarati or Hindi, https://jaypatel-ctrl.github.io/Jay_Game/english/

`index.html` is the page that lists the games. It also forwards old Snow Fight invite links (`?room=1234`) to `snow/`.

Room codes have 6 random letters. In the kite, snow, Kachuful and Mann ni Vaat games the room maker can remove a player and lock the room, and phones connect directly, so players in one room could find each other's IP address. Each page's `Content-Security-Policy` lists the only servers it may contact.
