# Math Practice

Math Practice is an offline web app for primary school children. A child can train additions, multiplications, and divisions, choose how many questions of each kind to do, get one extra try after a wrong answer, and see a report of mistakes at the end.

The app is a Progressive Web App. After the first visit it can be installed from Chrome on Android, or added to the Home Screen on iPhone, and then used without a network connection.

Live site: [https://vitoulet.github.io/math-for-dessert/](https://vitoulet.github.io/math-for-dessert/)

## Use the app

1. Choose how many additions, multiplications, and divisions to practise.
2. Pick which numbers to exercise. For multiplications, that can be specific tables such as 7 and 9.
3. Tap **Start**.
4. Enter each answer with the number pad, then tap **Check**. The app checks that answer against the question on screen.
5. If the first answer is wrong, the child gets one more try. A third try is not offered.
6. Read the report: wrong answers count as mistakes, including a miss on the second try.

Question ranges:

- Additions use only the numbers you pick, from 1 to 20. Both addends come from that selection.
- Multiplications use the selected tables from 1 to 12, with the other factor from 1 to 10.
- Divisions are exact: the divisor comes from the selected numbers from 1 to 12, and the answer is from 1 to 10.

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal.

To check the production build:

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

The published site is [https://vitoulet.github.io/math-for-dessert/](https://vitoulet.github.io/math-for-dessert/).

This project uses relative asset paths, so it works as a project site (`https://<user>.github.io/<repo>/`) or as a user site.

1. Push the repository to GitHub.
2. In the repository settings, open **Pages** and set the source to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds the app and publishes the `dist` folder, using the same Pages deploy steps as the training-tracker site.

GitHub Pages must be enabled before the first deploy. If it is off, the workflow fails with a Pages site not found error.

The first online visit caches the app. After that, the installed app can open offline.

## Install on a phone

- **Android Chrome:** open the page, then use **Install app** in the browser menu, or the install button on the start screen.
- **iPhone:** open the page, tap **Share**, then **Add to Home Screen**.

Install and offline use need HTTPS, which GitHub Pages provides.
