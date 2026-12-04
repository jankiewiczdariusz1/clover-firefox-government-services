#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
install_root="${XDG_DATA_HOME:-${HOME}/.local/share}/clover-firefox-government-services"
bin_dir="${HOME}/.local/bin"
manifest_dir="${HOME}/.mozilla/native-messaging-hosts"
manifest_path="${manifest_dir}/pl.bastionbiznesu.clover_firefox_government_services.json"
timestamp="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$install_root" "$bin_dir" "$manifest_dir"

for target in "$install_root/native_host.py" "$bin_dir/clover-firefox-bridge" "$manifest_path"; do
  if [[ -e "$target" ]]; then
    cp -a -- "$target" "${target}.backup-${timestamp}"
  fi
done

install -m 0700 -- "$script_dir/native_host.py" "$install_root/native_host.py"
install -m 0700 -- "$script_dir/firefox_bridge_cli.py" "$bin_dir/clover-firefox-bridge"

temporary_manifest="$(mktemp)"
trap 'rm -f -- "$temporary_manifest"' EXIT
python3 - "$install_root/native_host.py" >"$temporary_manifest" <<'PY'
import json
import sys

print(json.dumps({
    "name": "pl.bastionbiznesu.clover_firefox_government_services",
    "description": "Local native host for Clover Firefox Government Services Bridge",
    "path": sys.argv[1],
    "type": "stdio",
    "allowed_extensions": ["clover-government-services@bastion-biznesu.pl"],
}, ensure_ascii=False, indent=2))
PY
install -m 0600 -- "$temporary_manifest" "$manifest_path"

python3 -m py_compile "$install_root/native_host.py" "$bin_dir/clover-firefox-bridge"
python3 -m json.tool "$manifest_path" >/dev/null
printf 'Zainstalowano host: %s\n' "$manifest_path"
printf 'Zainstalowano klienta: %s\n' "$bin_dir/clover-firefox-bridge"
