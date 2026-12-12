#!/bin/sh
# Zip the extension for the Chrome Web Store: dist/codeowners-finder-<version>.zip
set -e
cd "$(dirname "$0")"
v=$(python3 -c 'import json;print(json.load(open("manifest.json"))["version"])')
mkdir -p dist
out="dist/codeowners-finder-$v.zip"
rm -f "$out"
zip -q "$out" manifest.json content.js missing.js panel.css icons/icon16.png icons/icon32.png icons/icon48.png icons/icon128.png
echo "$out"
