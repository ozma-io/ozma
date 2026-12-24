#!/bin/sh
set -e

if [ -z "$EXTERNAL_ORIGIN" ]; then
  if [ -n "$EXTERNAL_HOSTPORT" ]; then
    EXTERNAL_ORIGIN="${EXTERNAL_PROTOCOL:-http}://${EXTERNAL_HOSTPORT}"
  fi
fi

if [ -z "$KC_HOSTNAME" ]; then
  if [ -n "$EXTERNAL_ORIGIN" ]; then
    export KC_HOSTNAME="${EXTERNAL_ORIGIN}/auth"
  fi
fi

if [ -z "$KC_BOOTSTRAP_ADMIN_USERNAME" ]; then
  if [ -n "$ADMIN_EMAIL" ]; then
    export KC_BOOTSTRAP_ADMIN_USERNAME="$ADMIN_EMAIL"
  fi
fi

if [ -z "$KC_BOOTSTRAP_ADMIN_PASSWORD" ]; then
  if [ -n "$ADMIN_PASSWORD" ]; then
    export KC_BOOTSTRAP_ADMIN_PASSWORD="$ADMIN_PASSWORD"
  fi
fi

mkdir -p /opt/keycloak/data/import
# The subshell keeps "$@" (the kc.sh arguments) intact while the optional
# arguments are collected, each value as a single argument.
(
  set -- \
    --external-origin "$EXTERNAL_ORIGIN" \
    --admin-email "$ADMIN_EMAIL" \
    --admin-password "$ADMIN_PASSWORD"
  if [ -n "$OZMADB_CLIENT_SECRET" ]; then
    set -- "$@" --ozmadb-client-secret "$OZMADB_CLIENT_SECRET"
  fi
  if [ -n "$KEYCLOAK_LOCALES" ]; then
    set -- "$@" --locales "$KEYCLOAK_LOCALES"
  fi
  if [ -n "$KEYCLOAK_DEFAULT_LOCALE" ]; then
    set -- "$@" --default-locale "$KEYCLOAK_DEFAULT_LOCALE"
  fi
  /usr/local/bin/keycloak-prepare-realm.py "$@" \
    </etc/keycloak/realm.json \
    >/opt/keycloak/data/import/realm.json
)

exec /opt/keycloak/bin/kc.sh "$@"
