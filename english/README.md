# Bolu English

Learn English through Gujarati or Hindi: 12 topics with 4 lessons each, 5 daily tasks, questions and answers, and a robot called Bolu to talk with.

- `lessons.js`: all words, sentences, questions, prepared talks and common mistakes. The format is explained at the top of the file.
- `app.js`: the pages, exercises, progress and voice.
- `sw.js`: keeps a copy so lessons open without internet. Raise `?v=` in both `index.html` and `sw.js` on every change.

Progress is kept in the phone's browser only. The website has no AI: its robot follows prepared talks and catches common mistakes. The same files published as a Claude artifact (without the `Content-Security-Policy` line in `index.html`) also offer free talk with real AI through the viewer's own Claude account. Never put an AI key in this public folder.

Voice and microphone come from the phone's browser. With some browsers, what is spoken is sent to the browser maker's speech service.
