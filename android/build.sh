#!/bin/bash
# Rebuilds Vikotoryu.apk. On Ubuntu: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-21-jdk-headless
set -e; cd "$(dirname "$0")"; GAME="${1:-game}"; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build; mkdir -p build/classes build/assets/game; cp -r "$GAME"/{index.html,js,img,fonts} build/assets/game/
python3 version.py build/assets/game "${2:-6}" 2 "${3:-}" build/assets/game/version.txt
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d build/classes $(find src -name '*.java') 
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I $JAR -0 arsc -0 png -0 woff2 -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 build/raw.apk build/aligned.apk
apksigner sign --ks cle-vikotoryu.jks --ks-pass pass:vikotoryu --ks-key-alias viko --min-sdk-version 26 --out Vikotoryu.apk build/aligned.apk
rm -f Vikotoryu.apk.idsig
