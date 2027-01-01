# Rewind Club Android app

An Expo (React Native) app for the shop, using the same server as the website, so products, prices, stock and orders are shared. Change products at https://rewindclub.store/admin.

    npm install
    npx expo start --android        # opens in Expo Go
    npm run typecheck

To try orders safely, point the app at a local shop: `EXPO_PUBLIC_SITE_URL=http://10.0.2.2:4181 npx expo start --android`.

- `src/app/`: one file per screen
- `src/components/rack.tsx`: the two-rail rack and its close-up
- `src/lib/`: server calls, the saved bag and orders, colours and prints
- `npm run art` remakes the pictures after the website's `art.js` or `rack.js` changes

The size guide, prints' stories and list of states are copied from the website; change both.

## Install files

    npx eas-cli@latest build -p android --profile preview      # an APK to install directly
    npx eas-cli@latest build -p android --profile production   # for the Play Store

The signing key is kept in the karan0345 Expo account. Updates only install over an app signed with the same key.
