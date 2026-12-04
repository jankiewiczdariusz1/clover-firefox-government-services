#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
project_dir="$(cd -- "$script_dir/.." && pwd)"
source_dir="$project_dir/extension"
output_dir="$project_dir/dist"
version="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["version"])' "$source_dir/manifest.json")"
archive="$output_dir/clover-firefox-government-services-${version}.zip"

mkdir -p "$output_dir"
rm -f -- "$archive"
(cd "$source_dir" && zip -q -r "$archive" . -x '*.swp' '*~')
python3 -m json.tool "$source_dir/manifest.json" >/dev/null
printf '%s\n' "$archive"
