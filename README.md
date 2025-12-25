# mobile
Mobile

## Requirement
Node 20.19.6

## INIT

npx create-expo-app myApp
cd myApp

## RUN TEST
npm start
npm run web
npm run android
npm run ios

## Built

### Manual
npm install -g eas-cli
eas login
eas build:configure
-> Android
eas build --platform android
-> iOS
eas build --platform ios

### Cloud build
npx expo install expo-dev-client
npx expo login
npx expo build:android
npx expo build:ios

npx expo prebuild
npx expo run:android   // debug apk local
eas build -p android --profile preview  // APK
eas build -p android --profile production // AAB


## Build Window Local
Android Studio (Android 16 & SDK build tool && SDK Platform, plugin Fluter)
JDK 17 (Khai path ok)

eas build -p android --local