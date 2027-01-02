# Kachuful (Judgement)

https://jaypatel-ctrl.github.io/Jay_Game/Kachuful/

A card game for 2 to 10 players, each on their own phone, in Gujarati, Hindi and English. No accounts.

- `rules.js`: cards, bids, points and the computer player. Change the scoring in `pointsFor`.
- `online.js`: rooms. Phones connect directly to the room maker's phone with PeerJS.
- `look.js`: the four colour looks. It paints every surface on a canvas, because some phone browsers repaint page colours in dark mode.
- `screen.js` and `text.js`: what is shown, and every word in the three languages.
- `index.html`: the page and its styles. After changing a `.js` file, raise the `?v=` number of all five scripts here, or phones may mix old and new files for 10 minutes.
- `peerjs-1.5.5.min.js`: PeerJS (MIT licence in `peerjs-LICENSE.txt`).

The room maker's phone shuffles, checks every move and sends each player only their own cards. It has to hold all the hands to do that, so a room maker with technical skill could look at them. The game is saved on that phone after every move, so a closed page can be reopened within 6 hours.

- `safe.js`: saves on the phone are encrypted (AES-256-GCM, key made and kept by the browser). It also starts the other files, listed in `data-files` in `index.html`; a new file goes in that list.
- `fonts/`: the fonts, Open Font License, so the page asks nothing of Google.
