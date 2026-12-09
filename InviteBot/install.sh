#!/usr/bin/env bash
set -Eeuo pipefail

APP_NAME="HFX Invite Tracker"
SERVICE_NAME="hfx-invite-tracker"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_EXAMPLE="$APP_DIR/.env.example"
ENV_FILE="$APP_DIR/.env"
LOG_FILE="$APP_DIR/install.log"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

# ---------- HFX logo ----------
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

# ---------- Spinner ----------
spinner() {
  local pid="$1"
  local message="$2"
  local chars='|/-\'
  local i=0

  while kill -0 "$pid" 2>/dev/null; do
    printf "\r[%s] %s" "${chars:i++%4:1}" "$message"
    sleep 0.15
  done

  wait "$pid"
  local result=$?
  printf "\r"
  return "$result"
}

run_quietly() {
  local message="$1"
  shift

  "$@" >>"$LOG_FILE" 2>&1 &
  local pid=$!

  if spinner "$pid" "$message"; then
    printf "[✓] %s\n" "$message"
  else
    printf "\n[✗] %s failed. Log: %s\n" "$message" "$LOG_FILE"
    exit 1
  fi
}

fail() {
  echo
  echo "[✗] $*"
  echo "Install log: $LOG_FILE"
  exit 1
}

# ---------- Checks ----------
show_logo
touch "$LOG_FILE"

[[ "$EUID" -eq 0 ]] || fail "Run this installer with sudo: sudo bash install.sh"
[[ -f "$APP_DIR/package.json" ]] || fail "package.json nahi mila. Script project root mein honi chahiye."
[[ -f "$ENV_EXAMPLE" ]] || fail ".env.example nahi mila. Pehle .env.example file add karo."

command -v systemctl >/dev/null 2>&1 || fail "systemctl nahi mila; systemd-based Linux required hai."
command -v node >/dev/null 2>&1 || fail "Node.js installed nahi hai."
command -v npm >/dev/null 2>&1 || fail "npm installed nahi hai."

NODE_BIN="$(command -v node)"
NPM_BIN="$(command -v npm)"

# ---------- Environment file ----------
if [[ -e "$ENV_FILE" ]]; then
  echo "[i] Existing .env found; overwrite nahi karenge."
else
  echo "[i] .env.example se .env create ho raha hai..."
  cp "$ENV_EXAMPLE" "$ENV_FILE"
fi

chmod 600 "$ENV_FILE"

echo
echo "Environment values enter karo. Blank chhodne par existing value rahegi."
echo "Token/secret values terminal par hidden rahengi."
echo

TEMP_ENV="$(mktemp)"
trap 'rm -f "$TEMP_ENV"' EXIT

while IFS= read -r line || [[ -n "$line" ]]; do
  # Comments, blank lines, and non KEY=VALUE lines are preserved.
  if [[ "$line" =~ ^[[:space:]]*# ]] || [[ ! "$line" =~ ^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*= ]]; then
    printf '%s\n' "$line" >> "$TEMP_ENV"
    continue
  fi

  key="${line%%=*}"
  current_value="${line#*=}"
  key="$(echo "$key" | xargs)"

  # Remove simple surrounding quotes for prompt display.
  current_value="${current_value%\"}"
  current_value="${current_value#\"}"
  current_value="${current_value%\'}"
  current_value="${current_value#\'}"

  if [[ "$key" =~ (TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY) ]]; then
    read -r -s -p "$key (hidden; blank = keep existing): " new_value
    echo
  else
    read -r -p "$key [${current_value}]: " new_value
  fi

  if [[ -z "$new_value" ]]; then
    new_value="$current_value"
  fi

  # Escape backslashes and ampersands for sed replacement.
  escaped_value="$(printf '%s' "$new_value" | sed 's/[\/&]/\\&/g')"
  updated_line="$(printf '%s' "$line" | sed "s|=.*|=${escaped_value}|")"
  printf '%s\n' "$updated_line" >> "$TEMP_ENV"
done < "$ENV_FILE"

install -m 600 "$TEMP_ENV" "$ENV_FILE"

# ---------- Dependencies ----------
cd "$APP_DIR"
run_quietly "Installing npm dependencies" "$NPM_BIN" install --omit=dev

# ---------- systemd service ----------
BOT_USER="${SUDO_USER:-root}"
BOT_GROUP="$(id -gn "$BOT_USER" 2>/dev/null || echo root)"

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
echo "========================================"
echo " HFX Invite Tracker installation complete"
echo "========================================"
echo "Service: $SERVICE_NAME"
echo "Project: $APP_DIR"
echo
echo "Bot background mein run ho raha hai."
echo "Install log: $LOG_FILE"
echo "Service logs baad mein dekhne ke liye:"
echo "  sudo journalctl -u $SERVICE_NAME -f"
