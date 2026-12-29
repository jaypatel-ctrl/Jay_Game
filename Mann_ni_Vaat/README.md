# Mann ni Vaat

https://jaypatel-ctrl.github.io/Jay_Game/Mann_ni_Vaat/

A guessing game for 2 players, each on their own phone, in Gujarati, Hindi and English. No accounts.
Each player gets a secret from the same category. They take turns asking yes/no questions. A wrong guess costs only the turn. After a right guess the other player gets one last guess, so both can win.

- `words.js`: the secrets and the ready-made questions, in three languages. Add new ones at the end of a list, with their facts in `bot.js`.
- `rules.js`: amounts, turns, guesses and finding false answers.
- `bot.js`: the computer player for trying the game alone, and the facts it knows about every secret except friends.
- `online.js`: rooms. The second phone connects directly to the room maker's phone with PeerJS.
- `look.js`: the four colour looks. It paints every surface on a canvas, because some phone browsers repaint page colours in dark mode.
- `screen.js` and `text.js`: what is shown, and every word in the three languages.
- `index.html`: the page and its styles. After changing a `.js` file, raise the `?v=` number of all the scripts here, or phones may mix old and new files for 10 minutes.
- `peerjs-1.5.5.min.js`: PeerJS (MIT licence in `peerjs-LICENSE.txt`).

The room maker's phone holds both secrets, so a room maker with technical skill could look. Friends' names typed for "Our gang" go only to the two phones in the room, and stay on the phone that typed them for next time.
