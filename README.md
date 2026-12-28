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
