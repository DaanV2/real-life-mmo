# Real-Life MMO tasks. Run `just` to see them all. https://just.systems

set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-Command"]

# List the available recipes
default:
    @just --list

# Install dependencies
install:
    npm install

# Build the production app into build/
build:
    npm run build

# Install, build and start on a separate data folder, so your real data/ stays untouched
try data="data-try": install build (start data)

# Start the built app; prints the LAN address and a QR code for phones
[windows]
start $DATA_DIR="data":
    .\start.bat

# Start the built app; prints the LAN address and a QR code for phones
[unix]
start $DATA_DIR="data":
    ./start.sh

# Delete a try-out data folder to start over (refuses data/ and the project folder itself)
[confirm("Delete the try-out data folder?")]
reset data="data-try":
    node scripts/reset-data.mjs "{{ data }}"

# Dev server reachable from phones on the LAN (http://<lan-ip>:5173)
dev:
    npm run dev -- --host

# Lint, type check and unit tests (what CI runs first)
check:
    npm run lint
    npm run check
    npm run test:unit

# End-to-end tests in phone, tablet and laptop browsers
e2e:
    npm run test:e2e

# Format all files
format:
    npm run format
