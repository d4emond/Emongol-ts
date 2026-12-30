# Emongol TS

Cross-platform Expo project for the Minii demo app. The shared app and its profile, document carousel, card editor, and service screens are TypeScript. Expo runs that shared UI in a WebView on iOS and Android, so both platforms use the same screens. QR scanning uses the native Expo Camera screen.

## Run it

```sh
npm install
npm run start
```

Open the QR code with Expo Go on an iPhone or Android phone. To use a simulator or emulator:

```sh
npm run ios       # macOS with Xcode
npm run android   # Android SDK and emulator
```

## Install on an iPhone without Expo Go

The native app includes its TypeScript UI, fonts, and ID artwork in the app bundle. An installed preview build opens as its own app and does not need the development server or a local network.
On iPhone the app fills the screen. The two sample IDs are fictional CTF cards and can be changed in the card editor.

An iOS install build requires an Expo account, an Apple Developer Program membership, and the iPhone registered to that Apple team. From this project directory:

```sh
npx eas-cli@latest login
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile preview
```

Open the build link on the registered iPhone and install it. On iOS 16 or later, enable Developer Mode if iOS asks for it under **Settings → Privacy & Security → Developer Mode**.

## Receive updates from GitHub

The included GitHub workflow publishes changes on `main` to the Expo `preview` channel after you enable it. An installed preview build checks for updates when opened with internet access. Close and reopen the app after the update downloads to apply it.

First, sign in to Expo and link the project to your Expo account from the project directory.

```sh
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest update:configure
```

Commit and push the resulting `app.json` changes to `main`, then create and install the preview build using the commands above. The build must be made after update configuration.

For automatic publishing, add an `EXPO_TOKEN` repository secret in GitHub Actions settings using an access token from [Expo](https://expo.dev/settings/access-tokens). Add a repository variable named `EXPO_UPDATES_ENABLED` with the value `true`. The workflow is disabled until this variable is set.

Changes to the shared screens and artwork can arrive as updates. When changing native modules or native settings, increment the app version in `app.json` and install a new build.

Demo sign-in: username `admin`, password `admin`. The personal archive PIN is `6969`.

The iOS target supports iPhone and iPad on iOS 15.1 or later, in portrait or landscape. The archive picker accepts `image/*` plus SVG and converts decoded images to JPEG for storage, including WebP.

For a browser preview:

```sh
npm run web
```

The `start`, `ios`, `android`, and `web` scripts build the shared HTML bundle from `src/web/*.ts` before Expo starts. The generated bundle is ignored by Git.

## Project layout

- `App.tsx` — Expo native shell, WebView, and camera bridge.
- `App.web.tsx` — browser preview shell.
- `src/web/*.ts` — shared app behavior, screen rendering, and data handling.
- `src/web/*.css` — shared mobile UI styles and animations.
- `src/web/ids/` — card editor. Put your own card SVGs in `templates/` as `id-1-front.svg`, `id-1-back.svg`, `id-2-front.svg` and `id-2-back.svg`; they are the default cards and their text is editable. Any SVG up to 1 MB can also be imported in the editor; it is stored only on the device.
- `scripts/build-web.mjs` — bundles the TypeScript app and local assets for Expo.

Run `npm run typecheck` to build the bundle and check the Expo TypeScript shell.
