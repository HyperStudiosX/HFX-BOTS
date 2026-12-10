
#!/usr/bin/env bash
set -Eeuo pipefail

SERVICE="hfx-invite-tracker"
REPO_URL="https://github.com/HyperStudiosX/HFX-BOTS.git"
REPO_ROOT="/root/HFX-BOTS"
APP_DIR="$REPO_ROOT/InviteBot"
ENV_FILE="$APP_DIR/.env"
ENV_EXAMPLE="$APP_DIR/.env.example"
SERVICE_FILE="/etc/systemd/system/$SERVICE.service"
INSTALL_LOG="/var/log/hfx-invite-tracker-install.log"
INSTALL_URL="https://invbot.hfxdevx.cyou"

show_logo() {
  clear 2>/dev/null || true
  cat <<'LOGO'
░█░█░█▀▀░█░█░░░▀█▀░█▀█░█░█░▀█▀░▀█▀░█▀▀░░░█▀▄░█▀█░▀█▀
░█▀█░█▀▀░▄▀▄░░░░█░░█░█░▀▄▀░░█░░░█░░█▀▀░░░█▀▄░█░█░░█░
░▀░▀░▀░░░▀░▀░░░▀▀▀░▀░▀░░▀░░▀▀▀░░▀░░▀▀▀░░▀░░▀▀▀░░▀░
LOGO
  echo
  echo "          HFX INVITE TRACKER VPS MANAGER"
  echo
}

ok() { echo "[✓] $*"; }
info() { echo "[i] $*"; }
fail() {
  echo "[✗] $*" >&2
  echo "Log: $INSTALL_LOG" >&2
  exit 1
}

read_input() {
  [[ -r /dev/tty ]] || fail "Interactive VPS terminal required."
  read -r -p "$1" REPLY </dev/tty
}

run_task() {
  local message="$1"
  shift

  echo
  echo "[...] $message"

  if "$@" >>"$INSTALL_LOG" 2>&1; then
    ok "$message"
  else
    fail "$message failed. Check the log."
  fi
}

get_env() {
  local key="$1"
  [[ -f "$ENV_FILE" ]] || return 0
  grep -m1 "^${key}=" "$ENV_FILE" | cut -d '=' -f2- || true
}

check_os() {
  [[ -f /etc/os-release ]] || fail "Cannot detect Linux distribution."
  . /etc/os-release

  case "$ID" in
    ubuntu|debian) ;;
    *) fail "Only Ubuntu and Debian are supported." ;;
  esac

  command -v systemctl >/dev/null || fail "systemd is required."
}

install_dependencies() {
  check_os

  mkdir -p "$REPO_ROOT"
  touch "$INSTALL_LOG"

  run_task "Updating apt package lists" apt-get update
  run_task "Upgrading system packages" apt-get upgrade -y

  run_task "Installing Git, unzip and build tools" \
    apt-get install -y git curl ca-certificates unzip \
    build-essential python3 make g++

  local NODE_MAJOR=0

  if command -v node >/dev/null 2>&1; then
    NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
  fi

  if (( NODE_MAJOR < 20 )); then
    run_task "Setting up Node.js 22 repository" \
      bash -c 'curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/hfx-node-setup.sh && bash /tmp/hfx-node-setup.sh'

    run_task "Installing Node.js and npm" apt-get install -y nodejs
  else
    ok "Node.js $(node --version) already installed."
  fi

  command -v npm >/dev/null || fail "npm installation failed."
  command -v git >/dev/null || fail "Git installation failed."
}

clone_repository() {
  if [[ -d "$REPO_ROOT/.git" ]]; then
    info "Existing HFX-BOTS repository found."

    run_task "Updating repository" \
      git -C "$REPO_ROOT" pull --ff-only origin main
  elif [[ -e "$REPO_ROOT" ]]; then
    fail "$REPO_ROOT exists but is not a Git repository."
  else
    run_task "Cloning HFX-BOTS repository" \
      git clone --branch main --single-branch "$REPO_URL" "$REPO_ROOT"
  fi

  [[ -f "$APP_DIR/package.json" ]] || fail "InviteBot/package.json missing."
  [[ -f "$APP_DIR/config.js" ]] || fail "InviteBot/config.js missing."

  cd "$APP_DIR"
}

setup_env() {
  if [[ ! -f "$ENV_FILE" ]]; then
    [[ -f "$ENV_EXAMPLE" ]] || fail ".env.example missing."
    cp "$ENV_EXAMPLE" "$ENV_FILE"
  fi

  chmod 600 "$ENV_FILE"

  echo
  echo "Configure your Discord bot."
  echo "Press Enter to keep existing values."
  echo

  local old_token old_client old_guild old_prefix
  local old_name old_owner old_db old_log old_susp
  local old_age old_window

  old_token="$(get_env BOT_TOKEN)"
  old_client="$(get_env CLIENT_ID)"
  old_guild="$(get_env GUILD_ID)"
  old_prefix="$(get_env PREFIX)"
  old_name="$(get_env BOT_NAME)"
  old_owner="$(get_env OWNER_ID)"
  old_db="$(get_env DATABASE_PATH)"
  old_log="$(get_env INVITE_LOG_CHANNEL_ID)"
  old_susp="$(get_env SUSPICIOUS_LOG_CHANNEL_ID)"
  old_age="$(get_env MIN_ACCOUNT_AGE_DAYS)"
  old_window="$(get_env SUSPICIOUS_JOIN_WINDOW_SECONDS)"

  read -r -s -p "BOT_TOKEN (hidden): " BOT_TOKEN </dev/tty
  echo

  # Remove accidental spaces, tabs and newline characters.
  BOT_TOKEN="$(printf '%s' "$BOT_TOKEN" | tr -d '[:space:]')"
  [[ -n "$BOT_TOKEN" ]] || BOT_TOKEN="$old_token"

  ask() {
    local key="$1"
    local default="$2"
    read -r -p "$key [$default]: " REPLY </dev/tty
    REPLY="${REPLY//$'\r'/}"
    [[ -n "$REPLY" ]] || REPLY="$default"
  }

  ask CLIENT_ID "$old_client"; CLIENT_ID="$REPLY"
  ask GUILD_ID "$old_guild"; GUILD_ID="$REPLY"
  ask PREFIX "${old_prefix:-.}"; PREFIX="$REPLY"
  ask BOT_NAME "${old_name:-HFX Invite Tracker}"; BOT_NAME="$REPLY"
  ask OWNER_ID "$old_owner"; OWNER_ID="$REPLY"
  ask DATABASE_PATH "${old_db:-./data/invites.db}"; DATABASE_PATH="$REPLY"
  ask INVITE_LOG_CHANNEL_ID "$old_log"; INVITE_LOG_CHANNEL_ID="$REPLY"
  ask SUSPICIOUS_LOG_CHANNEL_ID "$old_susp"; SUSPICIOUS_LOG_CHANNEL_ID="$REPLY"
  ask MIN_ACCOUNT_AGE_DAYS "${old_age:-7}"; MIN_ACCOUNT_AGE_DAYS="$REPLY"
  ask SUSPICIOUS_JOIN_WINDOW_SECONDS "${old_window:-60}"; SUSPICIOUS_JOIN_WINDOW_SECONDS="$REPLY"

  [[ -n "$BOT_TOKEN" ]] || fail "BOT_TOKEN is required."
  [[ -n "$CLIENT_ID" ]] || fail "CLIENT_ID is required."

  umask 077

  {
    printf 'BOT_TOKEN=%s\n' "$BOT_TOKEN"
    printf 'CLIENT_ID=%s\n' "$CLIENT_ID"
    printf 'GUILD_ID=%s\n' "$GUILD_ID"
    printf 'PREFIX=%s\n' "$PREFIX"
    printf 'BOT_NAME=%s\n' "$BOT_NAME"
    printf 'OWNER_ID=%s\n' "$OWNER_ID"
    printf 'DATABASE_PATH=%s\n' "$DATABASE_PATH"
    printf 'INVITE_LOG_CHANNEL_ID=%s\n' "$INVITE_LOG_CHANNEL_ID"
    printf 'SUSPICIOUS_LOG_CHANNEL_ID=%s\n' "$SUSPICIOUS_LOG_CHANNEL_ID"
    printf 'MIN_ACCOUNT_AGE_DAYS=%s\n' "$MIN_ACCOUNT_AGE_DAYS"
    printf 'SUSPICIOUS_JOIN_WINDOW_SECONDS=%s\n' "$SUSPICIOUS_JOIN_WINDOW_SECONDS"
  } > "$ENV_FILE"

  unset BOT_TOKEN old_token
  chmod 600 "$ENV_FILE"

  ok ".env saved."
}

create_service() {
  cat > "$SERVICE_FILE" <<SERVICE
[Unit]
Description=HFX Invite Tracker Discord Bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=root
WorkingDirectory=$APP_DIR
ExecStart=$(command -v npm) start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
SERVICE

  chmod 644 "$SERVICE_FILE"

  run_task "Reloading systemd" systemctl daemon-reload
  run_task "Enabling bot service" systemctl enable "$SERVICE"
  run_task "Starting bot service" systemctl restart "$SERVICE"
}

install_bot() {
  install_dependencies
  clone_repository
  setup_env

  cd "$APP_DIR"

  run_task "Installing npm dependencies" npm install --omit=dev

  create_service

  echo
  ok "HFX Invite Tracker installation complete."
  systemctl status "$SERVICE" --no-pager || true
}

update_bot() {
  [[ -d "$REPO_ROOT/.git" ]] || fail "Bot is not installed."

  install_dependencies
  clone_repository

  [[ -f "$ENV_FILE" ]] || fail ".env missing. Use Install first."

  cd "$APP_DIR"

  run_task "Updating npm dependencies" npm install --omit=dev
  run_task "Restarting bot" systemctl restart "$SERVICE"

  ok "Update complete. Existing .env preserved."
}

uninstall_bot() {
  echo
  echo "This will remove the systemd service."
  read_input "Type YES to continue: "

  [[ "$REPLY" == "YES" ]] || {
    info "Uninstall cancelled."
    return
  }

  systemctl disable --now "$SERVICE" 2>/dev/null || true
  rm -f "$SERVICE_FILE"
  systemctl daemon-reload

  ok "Service removed."

  read_input "Delete project, .env and database too? (yes/NO): "

  if [[ "${REPLY,,}" == "yes" ]]; then
    [[ "$REPO_ROOT" == "/root/HFX-BOTS" ]] || fail "Unsafe deletion path."
    rm -rf -- "$REPO_ROOT"
    ok "Project directory deleted."
  else
    info "Project files preserved."
  fi
}

restart_bot() {
  systemctl restart "$SERVICE"
  ok "Bot restarted."
}

stop_bot() {
  systemctl stop "$SERVICE"
  ok "Bot stopped."
}

show_status() {
  systemctl status "$SERVICE" --no-pager --full || true
}

show_logs() {
  echo "Press Ctrl+C to return to the menu."
  journalctl -u "$SERVICE" -f
}

main_menu() {
  while true; do
    show_logo

    cat <<'MENU'
  [1] Install
  [2] Update
  [3] Uninstall
  [4] Restart
  [5] Stop
  [6] Status
  [7] Live Logs
  [8] Exit
MENU

    echo
    read_input "Select option [1-8]: "

    case "$REPLY" in
      1) install_bot ;;
      2) update_bot ;;
      3) uninstall_bot ;;
      4) restart_bot ;;
      5) stop_bot ;;
      6) show_status ;;
      7) show_logs ;;
      8) exit 0 ;;
      *) echo "Invalid option." ;;
    esac

    echo
    read_input "Press Enter to return to menu..."
  done
}

if [[ "$EUID" -ne 0 ]]; then
  command -v sudo >/dev/null 2>&1 || fail "Run as root."
  echo "Re-launching with sudo..."
  TEMP_SCRIPT="$(mktemp)"
  curl -fsSL "$INSTALL_URL" -o "$TEMP_SCRIPT"
  sudo bash "$TEMP_SCRIPT"
  STATUS=$?
  rm -f "$TEMP_SCRIPT"
  exit "$STATUS"
fi

main_menu
