#!/usr/bin/env bash
set -Eeuo pipefail

SERVICE_NAME="hfx-invite-tracker"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$APP_DIR/.env"
ENV_EXAMPLE="$APP_DIR/.env.example"
LOG_FILE="$APP_DIR/install.log"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

BOT_USER="${SUDO_USER:-root}"
BOT_GROUP="$(id -gn "$BOT_USER" 2>/dev/null || echo root)"
NPM_BIN="$(command -v npm || true)"

show_logo() {
  clear 2>/dev/null || true
  cat <<'LOGO'
 /$$   /$$ /$$$$$$$$ /$$   /$$       /$$$$$$ /$$   /$$ /$$    /$$ /$$$$$$ /$$$$$$$$ /$$$$$$$$       /$$$$$$$   /$$$$$$  /$$$$$$$$
| $$  | $$| $$_____/| $$  / $$      |_  $$_/| $$$ | $$| $$   | $$|_  $$_/|__  $$__/| $$_____/      | $$__  $$ /$$__  $$|__  $$__/
| $$  | $$| $$      |  $$/ $$/        | $$  | $$$$| $$| $$   | $$  | $$     | $$   | $$            | $$  \ $$| $$  \ $$   | $$
| $$$$$$$$| $$$$$    \  $$$$/         | $$  | $$ $$ $$|  $$ / $$/  | $$     | $$   | $$$$$         | $$$$$$$ | $$  | $$   | $$
| $$__  $$| $$__/     >$$  $$         | $$  | $$  $$$$ \  $$ $$/   | $$     | $$   | $$__/         | $$__  $$| $$  | $$   | $$
| $$  | $$| $$       /$$/\  $$        | $$  | $$\  $$$  \  $$$/    | $$     | $$   | $$            | $$  \ $$| $$  | $$   | $$
| $$  | $$| $$      | $$  \ $$       /$$$$$$| $$ \  $$   \  $/    /$$$$$$   | $$   | $$$$$$$$      | $$$$$$$/|  $$$$$$/   | $$
|__/  |__/|__/      |__/  |__/      |______/|__/  \__/    \_/    |______/   |__/   |________/      |_______/  \______/    |__/



LOGO
  echo
}

fail() {
  echo
  printf '[✗] %s\n' "$*"
  printf 'Log: %s\n' "$LOG_FILE"
  exit 1
}

spinner() {
  local pid="$1"
  local message="$2"
  local chars='|/-\'
  local i=0
  local result=0

  while kill -0 "$pid" 2>/dev/null; do
    printf '\r[%s] %s' "${chars:i%4:1}" "$message"
    i=$((i + 1))
    sleep 0.15
  done

  wait "$pid" || result=$?
  printf '\r'
  return "$result"
}

run_quietly() {
  local message="$1"
  shift

  "$@" >>"$LOG_FILE" 2>&1 &
  local pid=$!

  if spinner "$pid" "$message"; then
    printf '[✓] %s\n' "$message"
  else
    printf '\n[✗] %s failed.\n' "$message"
    fail "Check the install log for details."
  fi
}

prompt_value() {
  local key="$1"
  local default_value="$2"
  local secret="${3:-false}"
  local answer=""

  if [[ "$secret" == "true" ]]; then
    read -r -s -p "$key (hidden; blank = keep default): " answer
    echo
  else
    read -r -p "$key [$default_value]: " answer
  fi

  if [[ -z "$answer" ]]; then
    answer="$default_value"
  fi

  printf '%s' "$answer"
}

show_logo
touch "$LOG_FILE"

[[ "$EUID" -eq 0 ]] || fail "Run with sudo: sudo bash install.sh"
[[ -f "$APP_DIR/package.json" ]] || fail "package.json not found. Run this script from the project folder."
[[ -f "$APP_DIR/config.js" ]] || fail "config.js not found."
[[ -n "$NPM_BIN" ]] || fail "npm not found. Install Node.js 20+ and npm first."
command -v systemctl >/dev/null 2>&1 || fail "systemctl not found; systemd is required."

NODE_VERSION="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_VERSION >= 20 )) || fail "Node.js 20 or newer is required. Detected: $(node --version)"

if [[ ! -f "$ENV_FILE" && ! -f "$ENV_EXAMPLE" ]]; then
  fail "Neither .env nor .env.example exists. Create .env.example first."
fi

if [[ ! -f "$ENV_FILE" ]]; then
  cp "$ENV_EXAMPLE" "$ENV_FILE"
  echo "[i] Created .env from .env.example."
else
  echo "[i] Existing .env found; its values will be used as defaults."
fi

chmod 600 "$ENV_FILE"

# Read existing .env values as defaults.
get_env_value() {
  local key="$1"
  local value=""
  value="$(grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f2- || true)"
  value="${value%\"}"
  value="${value#\"}"
  value="${value%\'}"
  value="${value#\'}"
  printf '%s' "$value"
}

echo
echo "Enter your bot settings. Leave a prompt blank to keep its current value."
echo "BOT_TOKEN input is hidden."
echo

BOT_TOKEN="$(prompt_value BOT_TOKEN "$(get_env_value BOT_TOKEN)" true)"
CLIENT_ID="$(prompt_value CLIENT_ID "$(get_env_value CLIENT_ID)")"
GUILD_ID="$(prompt_value GUILD_ID "$(get_env_value GUILD_ID)")"
PREFIX="$(prompt_value PREFIX "$(get_env_value PREFIX || echo '.')")"
BOT_NAME="$(prompt_value BOT_NAME "$(get_env_value BOT_NAME || echo 'HFX Invite Tracker')")"
OWNER_ID="$(prompt_value OWNER_ID "$(get_env_value OWNER_ID)")"
DATABASE_PATH="$(prompt_value DATABASE_PATH "$(get_env_value DATABASE_PATH || echo './data/invites.db')")"
INVITE_LOG_CHANNEL_ID="$(prompt_value INVITE_LOG_CHANNEL_ID "$(get_env_value INVITE_LOG_CHANNEL_ID)")"
SUSPICIOUS_LOG_CHANNEL_ID="$(prompt_value SUSPICIOUS_LOG_CHANNEL_ID "$(get_env_value SUSPICIOUS_LOG_CHANNEL_ID)")"
MIN_ACCOUNT_AGE_DAYS="$(prompt_value MIN_ACCOUNT_AGE_DAYS "$(get_env_value MIN_ACCOUNT_AGE_DAYS || echo '7')")"
SUSPICIOUS_JOIN_WINDOW_SECONDS="$(prompt_value SUSPICIOUS_JOIN_WINDOW_SECONDS "$(get_env_value SUSPICIOUS_JOIN_WINDOW_SECONDS || echo '60')")"

[[ -n "$BOT_TOKEN" ]] || fail "BOT_TOKEN is required."
[[ -n "$CLIENT_ID" ]] || fail "CLIENT_ID is required."

# Write a clean .env using the variable names expected by config.js.
umask 077
cat > "$ENV_FILE" <<ENV
BOT_TOKEN=$BOT_TOKEN
CLIENT_ID=$CLIENT_ID
GUILD_ID=$GUILD_ID
PREFIX=$PREFIX
BOT_NAME=$BOT_NAME
OWNER_ID=$OWNER_ID
DATABASE_PATH=$DATABASE_PATH
INVITE_LOG_CHANNEL_ID=$INVITE_LOG_CHANNEL_ID
SUSPICIOUS_LOG_CHANNEL_ID=$SUSPICIOUS_LOG_CHANNEL_ID
MIN_ACCOUNT_AGE_DAYS=$MIN_ACCOUNT_AGE_DAYS
SUSPICIOUS_JOIN_WINDOW_SECONDS=$SUSPICIOUS_JOIN_WINDOW_SECONDS
ENV

chmod 600 "$ENV_FILE"
unset BOT_TOKEN

# Ensure the service user can read the project and .env.
chown "$BOT_USER:$BOT_GROUP" "$ENV_FILE"

cd "$APP_DIR"
run_quietly "Installing npm dependencies" "$NPM_BIN" install --omit=dev

cat > "$SERVICE_FILE" <<SERVICE
[Unit]
Description=HFX Invite Tracker Discord Bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$BOT_USER
Group=$BOT_GROUP
WorkingDirectory=$APP_DIR
ExecStart=$NPM_BIN start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
SERVICE

chmod 644 "$SERVICE_FILE"

run_quietly "Reloading systemd" systemctl daemon-reload
run_quietly "Enabling bot service" systemctl enable "$SERVICE_NAME"
run_quietly "Starting bot in background" systemctl restart "$SERVICE_NAME"

echo
echo "=========================================="
echo " HFX Invite Tracker installation finished"
echo "=========================================="
echo "Service: $SERVICE_NAME"
echo "Bot is configured to run in the background."
echo "Install log: $LOG_FILE"
echo
echo "Service status:"
systemctl --no-pager --full status "$SERVICE_NAME" || true
echo
echo "To view bot logs later:"
echo "  sudo journalctl -u $SERVICE_NAME -f"
