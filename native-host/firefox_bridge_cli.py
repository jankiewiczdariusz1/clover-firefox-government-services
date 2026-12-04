#!/usr/bin/env python3
"""Send one JSON command to the local Firefox bridge."""

from __future__ import annotations

import json
import os
import socket
import sys
from pathlib import Path


MAX_MESSAGE = 1_000_000


def socket_path() -> Path:
    runtime = os.environ.get("XDG_RUNTIME_DIR") or f"/run/user/{os.getuid()}"
    base = Path(runtime)
    if not base.is_dir() or base.stat().st_uid != os.getuid():
        base = Path("/tmp")
    return base / f"clover-firefox-government-services-{os.getuid()}.sock"


def main() -> int:
    if len(sys.argv) != 2:
        print("Użycie: clover-firefox-bridge '{\"action\":\"tabs\"}'", file=sys.stderr)
        return 2
    try:
        command = json.loads(sys.argv[1])
        if not isinstance(command, dict):
            raise ValueError("Polecenie musi być obiektem JSON.")
        payload = json.dumps(command, ensure_ascii=False, separators=(",", ":")).encode("utf-8") + b"\n"
        if len(payload) > MAX_MESSAGE:
            raise ValueError("Polecenie przekracza limit.")
        client = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        client.settimeout(40)
        client.connect(str(socket_path()))
        client.sendall(payload)
        buffer = bytearray()
        while b"\n" not in buffer:
            chunk = client.recv(65536)
            if not chunk:
                break
            buffer.extend(chunk)
            if len(buffer) > MAX_MESSAGE:
                raise ValueError("Odpowiedź przekracza limit.")
        response = json.loads(bytes(buffer).split(b"\n", 1)[0].decode("utf-8"))
        print(json.dumps(response, ensure_ascii=False, indent=2))
        return 0 if response.get("ok", True) else 1
    except Exception as error:
        print(json.dumps({"ok": False, "error": str(error)}, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
