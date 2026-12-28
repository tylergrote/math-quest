# Math 8 climb

A practice app for testing out of 8th grade math. Questions are sorted into the topics on the exam, with short lessons, a daily set, timed practice tests and a parent page.

- `questions.js`: lessons and question generators, one per skill. A skill ID and a seed always make the same question.
- `guide.js`: hands-on guided lessons, one per test skill, and the widgets they use.
- `app.js`, `index.html`: the app.

Don't change how an existing generator in `questions.js` draws its random numbers: saved answers are rebuilt from skill + seed.

- `cloud.js`, `firebase-config.js`: sync through Firestore with anonymous sign-in. The config identifies the project; it is not a password. The project and rules are shared with Piano Quest and Guitar Quest.
- `sw.js`: offline support. Change `VERSION` whenever any file changes.

Progress is stored under a long random family key (`?f=` in the link). Open the same link on another device to share it: Parent page, then **Add a device**.

Hosting is GitHub Pages (main branch, root folder).
