#!/bin/bash
# 用法：build.sh 網站資料夾 android框架.jar 金鑰庫 密碼檔 輸出.apk
# 需要：JDK、aapt、dalvik-exchange、zipalign、apksigner、rsvg-convert（Ubuntu: apt install aapt dalvik-exchange zipalign apksigner librsvg2-bin）
set -euo pipefail
P=$(cd "$(dirname "$0")" && pwd); SITE=$(realpath "$1"); FW=$(realpath "$2"); KS=$(realpath "$3"); PW=$(realpath "$4"); OUT=$(realpath -m "$5")
export JAVA_TOOL_OPTIONS=
W=$(mktemp -d); mkdir -p "$W"/{assets/site,gen,cls,dex,res}
cp -r "$P/src" "$W/src"; cp "$P/AndroidManifest.xml" "$W/"; DBG=
# TEST=1：測試用的安裝檔（可檢查、背景同步改連電腦上的假資料庫，不碰真的）
if [ "${TEST:-}" = 1 ]; then DBG=--debug-mode; sed -i 's/usesCleartextTraffic="false"/usesCleartextTraffic="true"/' "$W/AndroidManifest.xml"; sed -i 's#https://final-fantasy[^"]*#http://localhost:9099/#' "$W/src/tw/ff14/submarine/SyncJob.java"
  sed -i 's#^        // 手機把 App 凍結前.*#        h = h.replace("https://final-fantasy-xiv-watre-default-rtdb.asia-southeast1.firebasedatabase.app", "http://localhost:9099?ns=fake");#' "$W/src/tw/ff14/submarine/Page.java"; grep -q ns=fake "$W/src/tw/ff14/submarine/Page.java"; grep -q localhost:9099 "$W/src/tw/ff14/submarine/SyncJob.java"; fi
cp -r "$P"/res/. "$W/res/"; mkdir -p "$W/res/drawable-xxxhdpi" "$W/res/drawable-nodpi"
python3 -I "$P/icons.py" "$SITE/index.html" "$W/res"
cp "$SITE/index.html" "$W/assets/site/"; cp -r "$SITE/data" "$W/assets/site/"; cp "$P/web/app.js" "$W/assets/"
aapt package -f $DBG -M "$W/AndroidManifest.xml" -S "$W/res" -A "$W/assets" -I "$FW" -J "$W/gen" -F "$W/a.apk" -0 arsc
javac -nowarn --release 8 -Xlint:-options -encoding UTF-8 -cp "$FW" -d "$W/cls" $(find "$W/src" "$W/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$W/dex/classes.dex" "$W/cls"
(cd "$W/dex" && zip -q -X "$W/a.apk" classes.dex)
zipalign -f 4 "$W/a.apk" "$W/b.apk"
apksigner sign --ks "$KS" --ks-pass "file:$PW" --min-sdk-version 26 --out "$OUT" "$W/b.apk"
apksigner verify --min-sdk-version 26 --print-certs "$OUT" | head -3
aapt dump badging "$OUT" | grep -E '^package|sdkVersion|targetSdk|launchable|^application:'
echo "classes: $W/cls gen: $W/gen"; ls -l "$OUT"
