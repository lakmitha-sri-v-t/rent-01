# RentRoost

## Firebase

Configure these values in `.env` from `.env.example` before exporting the web app:

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`

Enable Email/Password in Firebase Authentication and add
`lakmitha-sri-v-t.github.io` to Authentication's authorized domains. Publish the
complete [`firestore.rules`](./firestore.rules) file to the same Firebase project
identified by `EXPO_PUBLIC_FIREBASE_PROJECT_ID`.

## GitHub Pages

This repository's Pages site is served from the root of `main`. The Expo
`experiments.baseUrl` is `/rent-01`; export with:

```sh
npx expo export --platform web --output-dir dist
```

Then publish the generated `dist` contents at the repository root. Keep the root
`index.html`, `_expo` bundle, and exported assets together.
