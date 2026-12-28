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

An iOS install build requires an Expo account, an Apple Developer Program membership, and the iPhone registered to that Apple team. From this project directory:

```sh
npx eas-cli@latest login
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile preview
```

Open the build link on the registered iPhone and install it. On iOS 16 or later, enable Developer Mode if iOS asks for it under **Settings → Privacy & Security → Developer Mode**.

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
- `src/web/id-cards/` — ID and driver’s license SVG templates.
- `scripts/build-web.mjs` — bundles the TypeScript app and local assets for Expo.

Run `npm run typecheck` to build the bundle and check the Expo TypeScript shell.
