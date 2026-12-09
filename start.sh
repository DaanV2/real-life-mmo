#!/bin/sh
# Real-Life MMO launcher (Linux / macOS).
# Loads .env (if present), applies defaults, checks Node.js and starts the server.
set -eu

cd "$(dirname "$0")"

# --- Node.js check -----------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
	echo "Error: Node.js was not found. Install Node.js 22.17 or newer from https://nodejs.org/" >&2
	exit 1
fi
if ! node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=17)?0:1)"; then
	echo "Error: Node.js 22.17 or newer is required (found $(node -v))." >&2
	echo "Download the current LTS from https://nodejs.org/" >&2
	exit 1
fi

# --- .env --------------------------------------------------------------------
# KEY=VALUE lines; '#' comments and blank lines ignored. Variables already set in
# the environment win over .env.
if [ -f .env ]; then
	while IFS= read -r line || [ -n "$line" ]; do
		line=$(printf '%s' "$line" | tr -d '\r')
		case "$line" in '' | '#'*) continue ;; esac
		case "$line" in *=*) ;; *) continue ;; esac
		key=$(printf '%s' "${line%%=*}" | sed 's/^export[[:space:]]*//; s/[[:space:]]*$//')
		value=${line#*=}
		value=$(printf '%s' "$value" | sed "s/^[[:space:]]*//; s/[[:space:]]*\$//; s/^\"\\(.*\\)\"\$/\\1/; s/^'\\(.*\\)'\$/\\1/")
		case "$key" in '' | *[!A-Za-z0-9_]* | [0-9]*) continue ;; esac
		if eval "[ -z \"\${$key+x}\" ]"; then
			export "$key=$value"
		fi
	done < .env
fi

# --- defaults ----------------------------------------------------------------
export PORT="${PORT:-3000}"
export HOST="${HOST:-0.0.0.0}"
export DATA_DIR="${DATA_DIR:-./data}"
export NODE_ENV="${NODE_ENV:-production}"
export MAX_UPLOAD_MB="${MAX_UPLOAD_MB:-10}"
export BODY_SIZE_LIMIT="${BODY_SIZE_LIMIT:-${MAX_UPLOAD_MB}M}"

mkdir -p "$DATA_DIR"

echo "Starting Real-Life MMO on http://$HOST:$PORT (data: $DATA_DIR)"
exec node build
