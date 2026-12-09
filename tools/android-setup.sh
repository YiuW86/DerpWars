#!/usr/bin/env bash
# Customises the Android project that `npx cap add android` generates.
# Run from the repository root after `npx cap add android`.
set -euo pipefail
APP=android/app/src/main
# Landscape only (either way up), and allow vibration for the touch buttons.
sed -i 's|android:name=".MainActivity"|android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"|' $APP/AndroidManifest.xml
sed -i 's|<uses-permission android:name="android.permission.INTERNET" />|<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.VIBRATE" />|' $APP/AndroidManifest.xml
# Full screen, screen stays on.
cp tools/android/MainActivity.java $APP/java/io/github/yiuw86/derpwars/MainActivity.java
# Icon background colour (matches the icon's red) and the icon / splash images.
sed -i 's|<color name="ic_launcher_background">.*</color>|<color name="ic_launcher_background">#E8343F</color>|' $APP/res/values/ic_launcher_background.xml
python3 tools/android/icons.py $APP/res
# Version from the CI run number, so each new APK installs over the old one.
if [ -n "${VERSION_CODE:-}" ]; then
  sed -i "s/versionCode 1$/versionCode ${VERSION_CODE}/; s/versionName \"1.0\"/versionName \"1.${VERSION_CODE}\"/" android/app/build.gradle
fi
echo "android project customised"
