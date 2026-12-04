#!/usr/bin/env bash
set -euo pipefail

host_manifest="${HOME}/.mozilla/native-messaging-hosts/pl.bastionbiznesu.clover_firefox_government_services.json"
client="${HOME}/.local/bin/clover-firefox-bridge"

python3 -m json.tool "$host_manifest" >/dev/null
host_path="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["path"])' "$host_manifest")"
test -x "$host_path"
test -x "$client"
test "$(stat -c '%a' "$host_manifest")" = "600"
test "$(stat -c '%a' "$host_path")" = "700"
printf 'Host Native Messaging: OK\n'
printf 'Manifest: %s\n' "$host_manifest"
printf 'Klient: %s\n' "$client"

if pgrep -f '[/]firefox-esr' >/dev/null; then
  if "$client" '{"action":"tabs"}' >/dev/null 2>&1; then
    printf 'Połączenie z dodatkiem: OK\n'
  else
    printf 'Połączenie z dodatkiem: NIEDOSTĘPNE (sprawdź instalację/podpis dodatku)\n'
  fi
else
  printf 'Firefox nie jest uruchomiony; test połączenia pominięty.\n'
fi
