# Chhupo Rustam (છૂપો રુસ્તમ)

The game was first called Imposter, and the secret player is the Chhupo Rustam.

English, Gujarati and Hindi word game: https://jaypatel-ctrl.github.io/Jay_Game/Chhupo_Rustam/

- `index.html`: the game. Words are in the `W` list, all other text is in `T`.
- `room.js`: joins phones to a room through free public MQTT relays. Messages are encrypted with a key made from the room code. The relays are meant for light use and have no uptime promise, so three are used at once. To change them, edit `RELAYS` here and the `connect-src` list at the top of `index.html`.
- `look.js`: the four colour sets and all drawing. Surfaces and faces are painted on a canvas so a phone's dark mode cannot recolour them.
- `sw.js`: saves the game on the phone after the first visit, so one-phone play opens without internet. Online rooms still need internet.
- `fonts/`: the fonts, Open Font License.
- `mqtt-5.18.1.min.js`: [MQTT.js](https://github.com/mqttjs/MQTT.js), MIT licence in `mqtt-LICENSE.md`.

The secret word reaches every phone and the screen hides it, so a player with browser developer tools could cheat.

- `safe.js`: saves on the phone are encrypted (AES-256-GCM, key made and kept by the browser).

The room maker can lock the room and remove players; only the room maker or the one who started a round can end it. There is no server, so this is enforced by each phone's game: someone who has the code and a changed copy could still listen. Make a new room then.
