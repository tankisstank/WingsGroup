#!/bin/bash
set -euo pipefail

base=/home/ubuntu/wings-travel
RELEASE_NAME="release-931b7ea"
candidate="$base/releases/$RELEASE_NAME"
previous_release="$(readlink -e "$base/current")"
previous_image="$(sudo docker inspect wingstravel-app-1 --format '{{.Image}}')"

echo "==> Candidate: $candidate"
echo "==> Previous release: $previous_release"
echo "==> Previous image: $previous_image"

test -d "$candidate"
test "$(readlink -e "$candidate")" = "$candidate"
test "$previous_release" != "$candidate"
test "$(dirname "$previous_release")" = "$base/releases"
test -f "$previous_release/docker-compose.production.yml"
test "$previous_image" = "$(tr -d '\r\n' < "$previous_release/APP_IMAGE_ID")"
candidate_image="$(tr -d '\r\n' < "$candidate/APP_IMAGE_ID")"
previous_ops="$(tr -d '\r\n' < "$previous_release/OPS_IMAGE_ID")"

for image in "$previous_image" "$candidate_image" "$previous_ops"; do
  case "$image" in sha256:*) ;; *) echo "Invalid image format: $image" >&2; exit 1 ;; esac
  test "$(sudo docker image inspect --format '{{.Id}}' "$image")" = "$image"
done

printf '%s\n' "$previous_release" > "$candidate/PREVIOUS_RELEASE"
printf '%s\n' "$previous_image" > "$candidate/PREVIOUS_IMAGE_ID"
printf 'services:\n  app:\n    image: %s\n' "$candidate_image" > "$candidate/pinned-compose.yml"
printf 'services:\n  app:\n    image: %s\n' "$previous_image" > "$candidate/rollback-compose.yml"

point_link() {
  test -L "$1" || test ! -e "$1"
  ln -s "$2" "$1.$RELEASE_NAME.$$"
  mv -Tf "$1.$RELEASE_NAME.$$" "$1"
}

activate() {
  sudo docker compose -f "$1/docker-compose.production.yml" -f "$2" \
    -p wingstravel --env-file "$base/shared/.env" \
    up -d --no-deps --no-build --pull never --force-recreate app
}

cutover_started=false
restore_on_failure() {
  status=$?
  trap - EXIT HUP INT TERM
  if test "$status" -ne 0 && test "$cutover_started" = true; then
    echo "Cutover failed, triggering automatic rollback..." >&2
    point_link "$base/current" "$previous_release"
    if ! activate "$previous_release" "$candidate/rollback-compose.yml"; then
      echo 'Rollback activation failed: manual recovery required.' >&2
      exit 1
    fi
    test "$(sudo docker inspect wingstravel-app-1 --format '{{.Image}}')" = "$previous_image"
    echo 'Restored previous release and immutable image; verify readiness.' >&2
  fi
  exit "$status"
}

trap restore_on_failure EXIT
trap 'exit 1' HUP INT TERM

echo "==> Updating previous symlink..."
point_link "$base/previous" "$previous_release"

echo "==> Switching current symlink..."
cutover_started=true
point_link "$base/current" "$candidate"

echo "==> Activating candidate container..."
activate "$candidate" "$candidate/pinned-compose.yml"

echo "==> Polling healthcheck /api/health/ready..."
ready=false
for attempt in $(seq 1 30); do
  echo "Attempt $attempt/30 checking readiness..."
  if curl -fsS http://127.0.0.1:3000/api/health/ready > "$candidate/active-ready.json" 2>/dev/null; then
    if python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["status"]=="ready"; assert d["checks"]["database"]==d["checks"]["redis"]=="up"; assert d["checks"]["leadDelivery"]=="configured"' "$candidate/active-ready.json" 2>/dev/null; then
      ready=true
      break
    fi
  fi
  sleep 2
done

test "$ready" = true
test "$(sudo docker inspect wingstravel-app-1 --format '{{.Image}}')" = "$candidate_image"
test "$(readlink -e "$base/previous")" = "$previous_release"
cutover_started=false
trap - EXIT HUP INT TERM

echo "==> Cutover SUCCESSFUL and verified ready!"
cat "$candidate/active-ready.json"
echo ""
