#!/bin/sh
# compiles every demo, then runs the one named: ./run.sh 01_first_component
npx tsc -p . >/dev/null || { npx tsc -p . | head -20; exit 1; }
node --import ./dom.mjs "out/$1.js"
