# Spoken English practice

A website with real Google login. Plain HTML and JavaScript, no build step.
Firebase handles login, saved progress, hosting and the AI replies (Gemini).

The site runs on GitHub Pages: https://dharma19-maker.github.io/english/

Try without an account works straight away. Google login and AI replies need the setup below.

## Set it up (about 45 minutes the first time)

Menu names in the Firebase console can change slightly.

1. **Create the project.** Go to https://console.firebase.google.com and create a project. Stay on the free Spark plan and don't add a card.
2. **Register a web app.** Project settings > General > Your apps > Web. Copy the `firebaseConfig` values into `config.js`.
3. **Turn on Google login.** Authentication > Sign-in method > Google > Enable. Choose your support email and save.
4. **Create the database.** Firestore Database > Create database > Production mode. Mumbai is `asia-south1`.
5. **Create a reCAPTCHA key.** In the Google Cloud console for the same project, search for reCAPTCHA and create a **Web** key. Add the domain `dharma19-maker.github.io`. Leave the checkbox challenge off. Copy the key into `recaptchaKey` in `config.js`.
6. **Register App Check.** Firebase console > Security > App Check > Apps > your web app > reCAPTCHA Enterprise. Paste the same key and save. AI replies won't work without this.
7. **Turn on the AI.** AI Services > AI Logic > Get started > **Gemini Developer API**. Don't choose the Agent Platform (Vertex AI) option, because it needs billing.
8. **Allow this site.** Authentication > Settings > Authorized domains > add `dharma19-maker.github.io`.
9. **Publish the database rules.** Firestore Database > Rules > paste everything from `firestore.rules` > Publish. They stop people from reading each other's data.
10. Commit the filled-in `config.js`. GitHub Pages updates by itself in a minute or two.

## Check it before you share it

1. Log in with your Gmail. A new account should open the registration form.
2. Do one chat with the mic in Chrome, tap End chat and look at the Dashboard.
3. Log out and log in again. Your progress should still be there.
4. Log in with a second Gmail account. It must start empty.

## Rules that come with the free AI

These come from Google's Gemini API terms:

- Users must be 18 or older. The registration form asks for this.
- On the free tier, Google may use what people say to improve its products, and human reviewers may read it. The login page says so.
- You can't offer the free tier to users in the EEA, UK or Switzerland. For those you need the paid tier.
- The free tier has usage limits shared by all your users. When they run out, Talk and 1 minute feedback stop for a while. Repeat and the Dashboard keep working.

Before you share it widely, add a short privacy policy page.

## Files

- `index.html`: the app
- `firebase.js`: login, database, AI and speech recognition
- `config.js`: your keys and the AI model name
- `firestore.rules`: who can read and write what
