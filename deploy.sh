#!/usr/bin/env bash
set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC} $*"; }
fail() { echo -e "${RED}[FAIL]${NC} $*"; exit 1; }
skip() { echo -e "${YELLOW}[SKIP]${NC} $*"; }
info() { echo -e "$*"; }

# Run a command locally or on the remote server
run_on_server() {
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh "$DEPLOY_HOST" "$@"
  else
    bash -c "$*"
  fi
}

# Run a multi-line script on server (passes via stdin)
run_script_on_server() {
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh "$DEPLOY_HOST" bash -s
  else
    bash
  fi
}

# Defaults
DEPLOY_MODE=""       # "remote" or "local"
DEPLOY_HOST=""
ENV_FILE=""
DOMAIN=""
ADMIN_EMAIL=""
ADMIN_PASSWORD=""
OZMA_USER_EMAIL=""
OZMA_USER_PASSWORD=""
OZMADB_CLIENT_SECRET=""
extra_env_lines=""

# Parse args
while [[ $# -gt 0 ]]; do
  case "$1" in
    --remote)      DEPLOY_MODE="remote"; [[ -n "${2:-}" ]] || fail "--remote requires a host argument (user@host)"; DEPLOY_HOST="$2"; shift 2 ;;
    --local)       DEPLOY_MODE="local"; shift ;;
    --env)         [[ -n "${2:-}" ]] || fail "--env requires a file path"; ENV_FILE="$2"; shift 2 ;;
    --domain)      [[ -n "${2:-}" ]] || fail "--domain requires a domain name"; DOMAIN="$2"; shift 2 ;;
    --admin-email) [[ -n "${2:-}" ]] || fail "--admin-email requires an email address"; ADMIN_EMAIL="$2"; shift 2 ;;
    --admin-password) [[ -n "${2:-}" ]] || fail "--admin-password requires a password"; ADMIN_PASSWORD="$2"; shift 2 ;;
    --ozma-email)  [[ -n "${2:-}" ]] || fail "--ozma-email requires an email address"; OZMA_USER_EMAIL="$2"; shift 2 ;;
    --ozma-password) [[ -n "${2:-}" ]] || fail "--ozma-password requires a password"; OZMA_USER_PASSWORD="$2"; shift 2 ;;
    --ozmadb-client-secret) [[ -n "${2:-}" ]] || fail "--ozmadb-client-secret requires a value"; OZMADB_CLIENT_SECRET="$2"; shift 2 ;;
    *) fail "Unknown argument: $1" ;;
  esac
done

# Load .env file if provided or auto-detect
if [[ -z "$ENV_FILE" && -f ".env" ]]; then
  ENV_FILE=".env"
fi

if [[ -n "$ENV_FILE" ]]; then
  [[ -f "$ENV_FILE" ]] || fail ".env file not found: $ENV_FILE"
  while IFS= read -r line || [[ -n "$line" ]]; do
    line=${line%$'\r'}
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    [[ "$key" =~ ^#.*$ || -z "$key" ]] && continue
    case "$key" in
      KEYCLOAK_BRAND_NAME|KEYCLOAK_LOCALES|KEYCLOAK_DEFAULT_LOCALE|OZMADB_JS_HTTP_ENABLED|OZMADB_JS_HTTP_ALLOWED_HOST)
        # Preserve Compose dotenv syntax, including quotes, escapes and comments.
        extra_env_lines+=$'\n'"$line"
        continue
        ;;
      DEPLOY_HOST|DOMAIN|ADMIN_EMAIL|ADMIN_PASSWORD|OZMA_USER_EMAIL|OZMA_USER_PASSWORD|OZMADB_CLIENT_SECRET) ;;
      *) continue ;;
    esac
    value="${line#*=}"
    value="${value#"${value%%[![:space:]]*}"}"   # trim leading whitespace
    # Decode once. Keep variable references literal and never evaluate shell code.
    if [[ "$value" == \"* || "$value" == \'* ]]; then
      quote=${value:0:1}
      decoded=
      i=1
      while :; do
        if (( i == ${#value} )); then
          IFS= read -r line || [[ -n "$line" ]] || fail "Unterminated quote for $key"
          decoded+=$'\n'
          value=${line%$'\r'}
          i=0
          continue
        fi
        char=${value:i:1}
        i=$((i + 1))
        [[ $char != "$quote" ]] || break
        next=${value:i:1}
        if [[ $char == \\ && $next == "$quote" ]]; then
          char=$quote
          i=$((i + 1))
        elif [[ $quote == '"' && $char == \\ ]]; then
          case "$next" in
            \\) char=\\ ;;
            n) char=$'\n' ;;
            r) char=$'\r' ;;
            t) char=$'\t' ;;
            *) decoded+=$char; continue ;;
          esac
          i=$((i + 1))
        fi
        decoded+=$char
      done
      [[ ${value:i} =~ ^[[:space:]]*(#.*)?$ ]] || fail "Unexpected text after quote for $key"
      value=$decoded
    else
      value="${value%%[[:space:]]#*}"
      value="${value%"${value##*[![:space:]]}"}"
      quote=
    fi
    if [[ $quote != "'" ]]; then
      value="${value//\$\$/\$}"
    fi
    # Only set if not already set via CLI
    if [[ -z "${!key}" ]]; then
      printf -v "$key" "%s" "$value"
    fi
  done < "$ENV_FILE"
fi

# If DEPLOY_HOST is set in env and mode not set, default to remote
if [[ -z "$DEPLOY_MODE" && -n "$DEPLOY_HOST" ]]; then
  DEPLOY_MODE="remote"
fi

# Interactive prompts for missing required variables
prompt_if_missing() {
  local varname="$1"
  local prompt="$2"
  local secret="${3:-false}"
  if [[ -z "${!varname}" ]]; then
    if [[ -t 0 ]]; then
      if [[ "$secret" == "true" ]]; then
        read -rsp "$prompt: " value; echo
      else
        read -rp "$prompt: " value
      fi
      printf -v "$varname" '%s' "$value"
    fi
  fi
}

prompt_if_missing DEPLOY_MODE      "Mode (remote/local)"
if [[ "${DEPLOY_MODE}" == "remote" ]]; then
  prompt_if_missing DEPLOY_HOST "SSH target (user@host)"
fi
prompt_if_missing DOMAIN           "Domain (e.g. example.com)"
prompt_if_missing ADMIN_EMAIL      "Keycloak admin email"
prompt_if_missing ADMIN_PASSWORD   "Keycloak admin password" true
prompt_if_missing OZMA_USER_EMAIL  "ozma user email"
prompt_if_missing OZMA_USER_PASSWORD "ozma user password" true

# Validate all required variables are set
validate_required() {
  local missing=()
  [[ -z "$DEPLOY_MODE" ]]         && missing+=("--local or --remote user@host")
  [[ -z "$DOMAIN" ]]              && missing+=("--domain / DOMAIN")
  [[ -z "$ADMIN_EMAIL" ]]         && missing+=("--admin-email / ADMIN_EMAIL")
  [[ -z "$ADMIN_PASSWORD" ]]      && missing+=("--admin-password / ADMIN_PASSWORD")
  [[ -z "$OZMA_USER_EMAIL" ]]     && missing+=("--ozma-email / OZMA_USER_EMAIL")
  [[ -z "$OZMA_USER_PASSWORD" ]]  && missing+=("--ozma-password / OZMA_USER_PASSWORD")
  if [[ "$DEPLOY_MODE" == "remote" && -z "$DEPLOY_HOST" ]]; then
    missing+=("SSH target (user@host) for --remote")
  fi
  if [[ ${#missing[@]} -gt 0 ]]; then
    echo -e "${RED}Missing required configuration:${NC}"
    for m in "${missing[@]}"; do echo "  - $m"; done
    exit 1
  fi
}

validate_required

stage_preflight() {
  info "\n==> Stage 1: Preflight"

  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh -o BatchMode=yes -o ConnectTimeout=10 "$DEPLOY_HOST" 'echo ok' > /dev/null 2>&1 \
      || fail "Cannot connect to $DEPLOY_HOST via SSH. Check your SSH config."
    ok "SSH connection to $DEPLOY_HOST"
  else
    ok "Local mode — no SSH needed"
  fi

  command -v curl > /dev/null || fail "curl is required on the local machine"
  ok "Preflight complete"
}

stage_preflight

stage_docker_install() {
  info "\n==> Stage 2: Docker install"

  if run_on_server 'docker version > /dev/null 2>&1'; then
    skip "Docker already installed"
    return
  fi

  info "Installing Docker..."
  run_on_server 'curl -fsSL https://get.docker.com | sh > /dev/null'

  # Re-check
  run_on_server 'docker version > /dev/null 2>&1' \
    || fail "Docker installation failed"

  ok "Docker installed"
}

stage_docker_install

# The server builds the same branch of the same repository as this checkout.
REPO_URL="${OZMA_REPO_URL:-$(git remote get-url origin)}"
# Servers usually have no GitHub SSH key.
if [[ "$REPO_URL" == git@github.com:* ]]; then
  REPO_URL="https://github.com/${REPO_URL#git@github.com:}"
fi
# Tokens saved in the local remote must not end up on the server.
if [[ "$REPO_URL" =~ ^(https?://)[^/@]*@(.*)$ ]]; then
  REPO_URL="${BASH_REMATCH[1]}${BASH_REMATCH[2]}"
fi
REPO_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

stage_deploy_repo() {
  info "\n==> Stage 3: Deploy repo"

  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    info "Pushing branch '$REPO_BRANCH' to origin..."
    git push origin "$REPO_BRANCH" \
      || fail "git push failed. Make sure you have push access."
    ok "Pushed to origin"
  fi

  {
    printf 'repo_url=%q\nrepo_branch=%q\n' "$REPO_URL" "$REPO_BRANCH"
    cat << 'REMOTE_SCRIPT'
    set -euo pipefail
    if [ -d "$HOME/ozma/.git" ]; then
      echo "Repo exists, updating..."
      git -C "$HOME/ozma" remote set-url origin "$repo_url"
      git -C "$HOME/ozma" fetch origin "$repo_branch"
      git -C "$HOME/ozma" checkout "$repo_branch" 2>/dev/null \
        || git -C "$HOME/ozma" checkout -b "$repo_branch" FETCH_HEAD
      git -C "$HOME/ozma" merge --ff-only FETCH_HEAD
    else
      echo "Cloning repo..."
      git clone --branch "$repo_branch" "$repo_url" "$HOME/ozma"
    fi
REMOTE_SCRIPT
  } | run_script_on_server

  ok "Repo deployed"
}

stage_deploy_repo

compose_env_value() {
  local value="$1"
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//\$/\$\$}"
  value="${value//$'\n'/\\n}"
  value="${value//$'\r'/\\r}"
  value="${value//$'\t'/\\t}"
  printf '"%s"' "$value"
}

stage_write_env() {
  info "\n==> Stage 4: Env setup"

  local env_content
  env_content="ADMIN_EMAIL=$(compose_env_value "$ADMIN_EMAIL")
ADMIN_PASSWORD=$(compose_env_value "$ADMIN_PASSWORD")
CADDY_ADDRESS=$(compose_env_value "${CADDY_ADDRESS_OVERRIDE:-${DOMAIN}}")
EXTERNAL_ORIGIN=$(compose_env_value "https://${DOMAIN}")
HTTP_PORT=$(compose_env_value "${HTTP_PORT_OVERRIDE:-80}")
HTTPS_PORT=$(compose_env_value "${HTTPS_PORT_OVERRIDE:-443}")
OZMADB_CLIENT_SECRET=$(compose_env_value "$OZMADB_CLIENT_SECRET")
OZMA_DOCKERFILE=docker/Dockerfile.ozma.prebuilt${extra_env_lines}"

  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh "$DEPLOY_HOST" 'umask 077; cat > "$HOME/ozma/.env"; chmod 600 "$HOME/ozma/.env"' <<< "$env_content"
  else
    (umask 077; printf '%s\n' "$env_content" > "$HOME/ozma/.env")
    chmod 600 "$HOME/ozma/.env"
  fi

  ok ".env written to ~/ozma/.env"
}

stage_write_env

stage_build_frontend() {
  info "\n==> Stage 4b: Build frontend locally"

  local script_dir
  script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

  command -v node > /dev/null || fail "node is required on the deploy machine to build the frontend"

  # Install deps if node_modules is missing or outdated
  if [[ ! -d "${script_dir}/node_modules" ]]; then
    info "Installing frontend dependencies..."
    (cd "${script_dir}" && corepack enable && YARN_NODE_LINKER=node-modules yarn install --immutable) \
      || fail "yarn install failed"
  fi

  info "Running yarn build..."
  (cd "${script_dir}" && YARN_NODE_LINKER=node-modules yarn build) \
    || fail "yarn build failed"

  # Upload dist/ to server
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    info "Uploading dist/ to server..."
    rsync -az --delete "${script_dir}/dist/" "${DEPLOY_HOST}:~/ozma/dist/" \
      || fail "rsync of dist/ failed"
  fi

  ok "Frontend built and uploaded"
}

stage_build_frontend

stage_docker_compose() {
  info "\n==> Stage 5: Docker Compose"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    cd "$HOME/ozma"
    docker compose pull
    docker compose up -d --build
REMOTE_SCRIPT

  ok "Docker Compose started"

  # Wait for Keycloak to become healthy
  info "Waiting for Keycloak to be ready..."

  local max_attempts=60   # 60 * 5s = 5 minutes
  local attempt=0
  until run_on_server 'docker exec ozma-keycloak-1 curl -fsS http://localhost:8080/auth/realms/master > /dev/null 2>&1'; do
    attempt=$((attempt + 1))
    if [[ $attempt -ge $max_attempts ]]; then
      fail "Keycloak did not become ready within 5 minutes. Check: docker compose logs keycloak"
    fi
    printf "."
    sleep 5
  done
  echo ""
  ok "Keycloak is ready"
}

stage_docker_compose

# Determine base URL for API calls
get_base_url() {
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    echo "https://${DOMAIN}"
  else
    echo "http://localhost:9080"
  fi
}

KC_ADMIN_TOKEN=""

# Obtain Keycloak admin token, stores in KC_ADMIN_TOKEN
kc_get_admin_token() {
  local base_url
  base_url="$(get_base_url)"

  local response
  response=$(curl -fsS \
    -d "client_id=admin-cli" \
    --data-urlencode "username=${ADMIN_EMAIL}" \
    --data-urlencode "password=${ADMIN_PASSWORD}" \
    -d "grant_type=password" \
    "${base_url}/auth/realms/master/protocol/openid-connect/token") \
    || fail "Could not obtain Keycloak admin token. Check ADMIN_EMAIL/ADMIN_PASSWORD."

  KC_ADMIN_TOKEN=$(echo "$response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  [[ -n "$KC_ADMIN_TOKEN" ]] || fail "Empty token in Keycloak response"
}

# Prints a field of the first object in a JSON array, or nothing for an empty array
json_first() {
  python3 -c '
import json, sys
items = json.load(sys.stdin)
print(items[0].get(sys.argv[1], "") if items else "")
' "$1"
}

stage_provision_users() {
  info "\n==> Stage 6: User provisioning"
  local base_url
  base_url="$(get_base_url)"
  local KC_OZMA_USER_ID=""

  # 6a — Verify Keycloak admin
  info "6a: Verifying Keycloak admin token..."
  kc_get_admin_token
  ok "Keycloak admin authenticated"

  # 6b — Create user in Keycloak realm: ozma
  info "6b: Checking for ozma user in Keycloak realm 'ozma'..."

  local encoded_email
  encoded_email=$(OZMA_USER_EMAIL="$OZMA_USER_EMAIL" python3 -c '
import os, urllib.parse
print(urllib.parse.quote(os.environ["OZMA_USER_EMAIL"], safe=""))
')

  local existing_users
  existing_users=$(curl -fsS \
    -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
    "${base_url}/auth/admin/realms/ozma/users?email=${encoded_email}&exact=true") \
    || fail "Failed to query Keycloak users"

  KC_OZMA_USER_ID=$(echo "$existing_users" | json_first id)

  if [[ -n "$KC_OZMA_USER_ID" ]]; then
    skip "Keycloak user ${OZMA_USER_EMAIL} already exists in realm ozma"
  else
    info "Creating user ${OZMA_USER_EMAIL} in realm ozma..."
    local create_body
    create_body=$(OZMA_USER_EMAIL="$OZMA_USER_EMAIL" python3 -c '
import json, os
email = os.environ["OZMA_USER_EMAIL"]
print(json.dumps({
  "username": email,
  "email": email,
  "enabled": True,
  "emailVerified": True
}))
')
    local create_http_code
    create_http_code=$(curl -fsS -o /dev/null -w "%{http_code}" \
      -X POST \
      -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "$create_body" \
      "${base_url}/auth/admin/realms/ozma/users") \
      || fail "Failed to create Keycloak user"

    [[ "$create_http_code" == "201" ]] || fail "Keycloak user creation returned HTTP $create_http_code"

    local user_data
    user_data=$(curl -fsS \
      -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
      "${base_url}/auth/admin/realms/ozma/users?email=${encoded_email}&exact=true") \
      || fail "Failed to fetch newly created user"
    KC_OZMA_USER_ID=$(echo "$user_data" | json_first id)
    [[ -n "$KC_OZMA_USER_ID" ]] || fail "Could not get user ID after creation"

    ok "Keycloak user created (id: ${KC_OZMA_USER_ID})"
  fi

  # Set password (always, even if user existed — ensures correct password)
  info "Setting password for Keycloak user..."
  local password_body
  password_body=$(OZMA_USER_PASSWORD="$OZMA_USER_PASSWORD" python3 -c '
import json, os
print(json.dumps({
  "type": "password",
  "value": os.environ["OZMA_USER_PASSWORD"],
  "temporary": False
}))
')
  curl -fsS \
    -X PUT \
    -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$password_body" \
    "${base_url}/auth/admin/realms/ozma/users/${KC_OZMA_USER_ID}/reset-password" \
    || fail "Failed to set password for Keycloak user"
  ok "Keycloak user password set"

  # 6c — Create user in ozma database
  info "6c: Creating user in ozma database..."

  # Get ozma realm token for admin (admin is in realm ozma via keycloak-prepare-realm.py)
  # The public `ozma` client does not accept passwords, so use the confidential one.
  local client_data
  client_data=$(curl -fsS \
    -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
    "${base_url}/auth/admin/realms/ozma/clients?clientId=ozmadb") \
    || fail "Failed to query the ozmadb Keycloak client"
  local client_secret
  client_secret=$(echo "$client_data" | json_first secret)
  [[ -n "$client_secret" ]] || fail "The ozmadb Keycloak client has no secret"

  local ozma_admin_token
  local token_response
  token_response=$(curl -fsS \
    -d "client_id=ozmadb" \
    --data-urlencode "client_secret=${client_secret}" \
    --data-urlencode "username=${ADMIN_EMAIL}" \
    --data-urlencode "password=${ADMIN_PASSWORD}" \
    -d "grant_type=password" \
    "${base_url}/auth/realms/ozma/protocol/openid-connect/token") \
    || fail "Could not obtain ozma realm token for admin."
  ozma_admin_token=$(echo "$token_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  [[ -n "$ozma_admin_token" ]] || fail "Empty ozma admin token"

  # Check if user already exists in public.users
  local query_body
  query_body=$(OZMA_USER_EMAIL="$OZMA_USER_EMAIL" python3 -c '
import json, os
quote = chr(39)
name = quote + os.environ["OZMA_USER_EMAIL"].replace(quote, quote * 2) + quote
print(json.dumps({"query": f"SELECT id FROM public.users WHERE name = {name} LIMIT 1"}))
')
  local existing_ozma_user
  existing_ozma_user=$(curl -fsS \
    -X POST \
    -H "Authorization: Bearer ${ozma_admin_token}" \
    -H "Content-Type: application/json" \
    -d "$query_body" \
    "${base_url}/api/views/anonymous/entries") \
    || fail "Failed to query ozma users"

  local has_rows
  has_rows=$(echo "$existing_ozma_user" | python3 -c "
import json, sys
d = json.load(sys.stdin)
rows = d.get('result', {}).get('rows', [])
print(len(rows))
" 2>/dev/null || echo "0")

  if [[ "$has_rows" -gt 0 ]]; then
    skip "ozma DB user ${OZMA_USER_EMAIL} already exists"
  else
    info "Inserting ${OZMA_USER_EMAIL} into public.users..."
    local insert_body
    insert_body=$(OZMA_USER_EMAIL="$OZMA_USER_EMAIL" python3 -c '
import json, os
print(json.dumps({
  "operations": [{
    "type": "insert",
    "entity": {"schema": "public", "name": "users"},
    "fields": {
      "name": os.environ["OZMA_USER_EMAIL"],
      "description": "",
      "is_enabled": True,
      "is_root": False,
      "metadata": {}
    }
  }]
}))
')
    local insert_http_code
    insert_http_code=$(curl -fsS -o /dev/null -w "%{http_code}" \
      -X POST \
      -H "Authorization: Bearer ${ozma_admin_token}" \
      -H "Content-Type: application/json" \
      -d "$insert_body" \
      "${base_url}/api/transaction") \
      || fail "Failed to insert ozma user"

    [[ "$insert_http_code" == "200" ]] || fail "ozma user insert returned HTTP $insert_http_code"
    ok "ozma DB user created"
  fi

  ok "User provisioning complete"
}

stage_provision_users

stage_seed_field_attributes() {
  info "\n==> Stage 7: Seed field attributes"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb << 'SQL'
      INSERT INTO public.fields_attributes (schema_id, field_entity_id, field_name, attributes, priority, allow_broken)
      SELECT
        (SELECT id FROM public.schemas WHERE name = 'admin'),
        (SELECT id FROM public.entities WHERE name = 'color_variants' AND schema_id = (SELECT id FROM public.schemas WHERE name = 'funapp')),
        field_name,
        attributes,
        0,
        false
      FROM (VALUES
        ('background', '@{
    caption = { schema: ''admin'', message: ''Background'' },
    cell_color = case when current_theme() in (''admin.light_old'') then { background: background } end,
    option_variant = case when current_theme() not in (''admin.light_old'') then { background: background } end
}'),
        ('foreground', '@{
    caption = { schema: ''admin'', message: ''Foreground'' },
    cell_color = case when current_theme() in (''admin.light_old'') then { background: foreground } end,
    option_variant = case when current_theme() not in (''admin.light_old'') then { background: foreground } end
}'),
        ('border', '@{
    caption = { schema: ''admin'', message: ''Border'' },
    cell_color = case when current_theme() in (''admin.light_old'') then { background: border } end,
    option_variant = case when current_theme() not in (''admin.light_old'') then { background: border } end
}'),
        ('name', '@{
    caption = { schema: ''admin'', message: ''Name'' },
    cell_color = case when current_theme() in (''admin.light_old'') then { background: background, border: border } end,
    option_variant = case when current_theme() not in (''admin.light_old'') then { background: background, border: border } end
}'),
        ('theme_id', '@{
    caption = { schema: ''admin'', message: ''Theme'' }
}')
      ) AS t(field_name, attributes)
      ON CONFLICT ON CONSTRAINT "__unique__fields_attributes__name" DO NOTHING;
SQL
REMOTE_SCRIPT

  ok "Field attributes seeded"
}

stage_seed_field_attributes

stage_seed_base_themes() {
  info "\n==> Stage 7a: Seed base color themes"

  local seed_file
  seed_file="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/ozmadb/seed_color_themes.sql"
  [[ -f "$seed_file" ]] || fail "seed file not found: $seed_file"

  # The baked catalog is applied from the local checkout (not the server's
  # cloned copy), so any deploy ships the full theme set regardless of branch.
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh "$DEPLOY_HOST" 'docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb -v ON_ERROR_STOP=1' \
      < "$seed_file" || fail "base theme seeding failed"
  else
    docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb -v ON_ERROR_STOP=1 \
      < "$seed_file" || fail "base theme seeding failed"
  fi

  ok "Base color themes seeded"
}

stage_seed_base_themes

stage_seed_glass_cool_theme() {
  info "\n==> Stage 7b: Seed light-glass-cool theme"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb << 'SQL'
      INSERT INTO funapp.color_themes (schema_id, name, localized_name)
      SELECT schema_id, 'light-glass-cool',
             '{"ru": "Светлая стеклянная (холодная)", "en": "Light glass (cool)"}'
      FROM funapp.color_themes
      WHERE name = 'light-glass'
        AND NOT EXISTS (
          SELECT 1 FROM funapp.color_themes WHERE name = 'light-glass-cool'
        )
      LIMIT 1;

      INSERT INTO funapp.color_variants
        (name, theme_id, foreground, background, border,
         font_weight, font_style, text_decoration)
      SELECT v.name, t_new.id, v.foreground, v.background, v.border,
             v.font_weight, v.font_style, v.text_decoration
      FROM funapp.color_variants v
      JOIN funapp.color_themes t_old
        ON v.theme_id = t_old.id AND t_old.name = 'light-glass'
      JOIN funapp.color_themes t_new
        ON t_new.name = 'light-glass-cool'
      WHERE NOT EXISTS (
        SELECT 1 FROM funapp.color_variants x WHERE x.theme_id = t_new.id
      );

      UPDATE funapp.color_variants cv
      SET background = '#e9f2f2', foreground = '#0b1b1e',
          border = 'rgba(10, 35, 40, 0.12)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'light-glass-cool'
        AND cv.name = 'pageBackground';

      UPDATE funapp.color_variants cv
      SET background = '#ffffff', foreground = '#0b1b1e',
          border = 'rgba(10, 35, 40, 0.12)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'light-glass-cool'
        AND cv.name = 'default';
SQL
REMOTE_SCRIPT

  ok "light-glass-cool theme seeded"
}

stage_seed_glass_cool_theme

stage_seed_glass_warm_theme() {
  info "\n==> Stage 7b2: Seed light-glass-warm theme"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb << 'SQL'
      INSERT INTO funapp.color_themes (schema_id, name, localized_name)
      SELECT schema_id, 'light-glass-warm',
             '{"ru": "Светлая стеклянная (тёплая)", "en": "Light glass (warm)"}'
      FROM funapp.color_themes
      WHERE name = 'light-glass'
        AND NOT EXISTS (
          SELECT 1 FROM funapp.color_themes WHERE name = 'light-glass-warm'
        )
      LIMIT 1;

      INSERT INTO funapp.color_variants
        (name, theme_id, foreground, background, border,
         font_weight, font_style, text_decoration)
      SELECT v.name, t_new.id, v.foreground, v.background, v.border,
             v.font_weight, v.font_style, v.text_decoration
      FROM funapp.color_variants v
      JOIN funapp.color_themes t_old
        ON v.theme_id = t_old.id AND t_old.name = 'light-glass'
      JOIN funapp.color_themes t_new
        ON t_new.name = 'light-glass-warm'
      WHERE NOT EXISTS (
        SELECT 1 FROM funapp.color_variants x WHERE x.theme_id = t_new.id
      );

      UPDATE funapp.color_variants cv
      SET background = '#f3efe6', foreground = '#241f18',
          border = 'rgba(60, 48, 30, 0.13)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'light-glass-warm'
        AND cv.name = 'pageBackground';

      UPDATE funapp.color_variants cv
      SET background = '#fffdf8', foreground = '#241f18',
          border = 'rgba(60, 48, 30, 0.13)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'light-glass-warm'
        AND cv.name = 'default';
SQL
REMOTE_SCRIPT

  ok "light-glass-warm theme seeded"
}

stage_seed_glass_warm_theme

stage_retint_dark_glass() {
  info "\n==> Stage 7c: Retint dark-glass variants to Glass 2.0 palette"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec -i ozma-postgres-1 psql -U postgres -d ozmadb << 'SQL'
      UPDATE funapp.color_variants cv
      SET background = '#0e1920', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.11)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'default';

      UPDATE funapp.color_variants cv
      SET background = '#081217', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.11)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'pageBackground';

      UPDATE funapp.color_variants cv
      SET background = '#04090b', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.08)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'background';

      UPDATE funapp.color_variants cv
      SET background = '#0d181f', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.11)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'reference';

      UPDATE funapp.color_variants cv
      SET background = 'rgba(14, 25, 32, 0.42)', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.11)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'interface';

      UPDATE funapp.color_variants cv
      SET background = 'rgba(14, 25, 32, 0.56)', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.11)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'menuEntry';

      UPDATE funapp.color_variants cv
      SET background = '#12212a', foreground = '#f1f7f7',
          border = 'rgba(255, 255, 255, 0.12)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'kanbanCard';

      UPDATE funapp.color_variants cv
      SET background = '#0a1418', foreground = '#d7e4e4',
          border = 'rgba(255, 255, 255, 0.14)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'dark';

      UPDATE funapp.color_variants cv
      SET background = '#2dd4bf', foreground = '#04211d',
          border = '#2dd4bf'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'button';

      UPDATE funapp.color_variants cv
      SET background = 'rgba(45, 212, 191, 0.2)', foreground = '#f1f7f7',
          border = 'rgba(45, 212, 191, 0.42)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'primary';

      UPDATE funapp.color_variants cv
      SET background = 'rgba(70, 200, 207, 0.15)', foreground = '#f1f7f7',
          border = 'rgba(70, 200, 207, 0.3)'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'info';

      UPDATE funapp.color_variants cv
      SET foreground = '#f1f7f7'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'secondary';

      UPDATE funapp.color_variants cv
      SET foreground = '#2dd4bf', border = '#2dd4bf'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'outline-primary';

      UPDATE funapp.color_variants cv
      SET foreground = '#46c8cf', border = '#46c8cf'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'outline-info';

      UPDATE funapp.color_variants cv
      SET foreground = '#cfe0e0', border = '#33464a'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'outline-dark';

      UPDATE funapp.color_variants cv
      SET foreground = '#cfe0e0', border = '#7f9598'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.name = 'outline-light';

      UPDATE funapp.color_variants cv
      SET foreground = '#f1f7f7'
      FROM funapp.color_themes ct
      WHERE cv.theme_id = ct.id AND ct.name = 'dark-glass'
        AND cv.foreground IN ('#E6EDF3', '#e2e8f0', '#e7ecef', '#d8e0e5');
SQL
REMOTE_SCRIPT

  ok "dark-glass variants retinted"
}

stage_retint_dark_glass

stage_clear_settings() {
  info "\n==> Stage 8: Clear default settings"

  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec ozma-postgres-1 psql -U postgres -d ozmadb -c "
      DELETE FROM funapp.settings WHERE name IN ('banner_message', 'banner_important', 'show_sign_up_button_in_banner', 'show_invite_button_in_banner');
    "
REMOTE_SCRIPT

  ok "Default settings cleared"
}

stage_clear_settings

stage_seed_base_settings() {
  info "\n==> Stage 8a: Seed base settings (font size, header geometry)"

  # Set-if-absent so a redeploy never clobbers an instance's own values.
  # Header values are pixels: a slightly tighter page header than the
  # stylesheet fallback, and editable afterwards in Settings.
  run_script_on_server << 'REMOTE_SCRIPT'
    set -euo pipefail
    docker exec ozma-postgres-1 psql -U postgres -d ozmadb -c "
      insert into funapp.settings (name, value)
      select d.name, d.value
      from (values
        ('font_size', '14'),
        ('header_title_font_size', '20'),
        ('header_padding_top', '10'),
        ('header_padding_bottom', '4')
      ) as d(name, value)
      where not exists (select 1 from funapp.settings s where s.name = d.name);
    "
REMOTE_SCRIPT

  ok "Base settings seeded (font_size, header_title_font_size, header_padding_top/bottom)"
}

stage_seed_base_settings
