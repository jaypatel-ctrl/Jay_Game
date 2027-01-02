# Mann ni Vaat

https://jaypatel-ctrl.github.io/Jay_Game/Mann_ni_Vaat/

A guessing game for 2 players, each on their own phone, in English, with Gujarati and Hindi as a choice. No accounts.
Each player gets a secret from the same category. They take turns asking yes/no questions. A wrong guess costs only the turn. After a right guess the other player gets one last guess, so both can win.

- `words.js`: the secrets and the ready-made questions, in three languages. Add new ones at the end of a list, with their facts in `bot.js` and `asks.js`.
- `asks.js`: more questions, the words that mean them when typed, and who each is true for (for the computer player).
- `hints.js`: open questions such as “Which team?”, and the answers the phone suggests.
- `rules.js`: amounts, turns, guesses and finding false answers.
- `bot.js`: the computer player for trying the game alone, and the facts it knows about every secret except friends.
- `online.js`: rooms. The second phone connects directly to the room maker's phone with PeerJS.
- `lock.js`: encryption with keys made from the room code, and the fingerprints that keep each secret on its own phone.
- `look.js`: the four colour looks. It paints every surface on a canvas, because some phone browsers repaint page colours in dark mode.
- `screen.js` and `text.js`: what is shown, and every word in the three languages.
- `index.html`: the page and its styles. After changing a `.js` file, raise the `?v=` number of all the scripts here, or phones may mix old and new files for 10 minutes.
- `peerjs-1.5.5.min.js`: PeerJS (MIT licence in `peerjs-LICENSE.txt`).

Each phone picks its own secret and sends only a SHA-256 fingerprint of it, so not even the room maker can look; both are opened and checked at the end. Everything between the phones is encrypted with AES-256-GCM on top of WebRTC's own encryption. Not protected: whoever gets the invite link before the friend can join, the two phones can find each other's IP address, and the page itself is as safe as this repository and GitHub Pages. Friends' names typed for "Our gang" go only to the two phones in the room, and stay on the phone that typed them for next time.

- `safe.js`: saves on the phone are encrypted (AES-256-GCM, key made and kept by the browser). It also starts the other files, listed in `data-files` in `index.html`; a new file goes in that list.
- `fonts/`: the fonts, Open Font License, so the page asks nothing of Google.
