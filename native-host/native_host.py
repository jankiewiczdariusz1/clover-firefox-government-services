#!/usr/bin/env python3
"""Firefox Native Messaging host with a per-user Unix socket bridge."""

from __future__ import annotations

import json
import os
import socket
import struct
import sys
import threading
import uuid
from pathlib import Path


ADDON_ID = "clover-government-services@bastion-biznesu.pl"
MAX_MESSAGE = 1_000_000
WAITERS: dict[str, socket.socket] = {}
LOCK = threading.Lock()
STDOUT_LOCK = threading.Lock()


def socket_path() -> Path:
    runtime = os.environ.get("XDG_RUNTIME_DIR") or f"/run/user/{os.getuid()}"
    base = Path(runtime)
    if not base.is_dir() or base.stat().st_uid != os.getuid():
        base = Path("/tmp")
    return base / f"clover-firefox-government-services-{os.getuid()}.sock"


def read_native() -> dict | None:
    header = sys.stdin.buffer.read(4)
    if not header:
        return None
    if len(header) != 4:
        raise RuntimeError("Niepełny nagłówek Native Messaging.")
    length = struct.unpack("<I", header)[0]
    if length > MAX_MESSAGE:
        raise RuntimeError("Wiadomość Native Messaging przekracza limit.")
    payload = sys.stdin.buffer.read(length)
    if len(payload) != length:
        raise RuntimeError("Niepełna wiadomość Native Messaging.")
    return json.loads(payload.decode("utf-8"))


def write_native(message: dict) -> None:
    payload = json.dumps(message, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(payload) > MAX_MESSAGE:
        raise RuntimeError("Polecenie przekracza limit Native Messaging.")
    with STDOUT_LOCK:
        sys.stdout.buffer.write(struct.pack("<I", len(payload)))
        sys.stdout.buffer.write(payload)
        sys.stdout.buffer.flush()


def send_client(client: socket.socket, message: dict) -> None:
    payload = json.dumps(message, ensure_ascii=False, separators=(",", ":")).encode("utf-8") + b"\n"
    try:
        client.sendall(payload)
    except OSError:
        pass
    finally:
        client.close()


def expire_waiter(request_id: str) -> None:
    with LOCK:
        client = WAITERS.pop(request_id, None)
    if client is not None:
        send_client(client, {"ok": False, "error": "Przekroczono czas oczekiwania na odpowiedź dodatku Firefox."})


def handle_client(client: socket.socket) -> None:
    try:
        client.settimeout(35)
        buffer = bytearray()
        while b"\n" not in buffer:
            chunk = client.recv(min(65536, MAX_MESSAGE + 1 - len(buffer)))
            if not chunk:
                break
            buffer.extend(chunk)
            if len(buffer) > MAX_MESSAGE:
                raise ValueError("Polecenie przekracza limit.")
        request = json.loads(bytes(buffer).split(b"\n", 1)[0].decode("utf-8"))
        if not isinstance(request, dict):
            raise ValueError("Polecenie musi być obiektem JSON.")
        request_id = str(request.get("id") or uuid.uuid4())
        request["id"] = request_id
        with LOCK:
            if request_id in WAITERS:
                raise ValueError("Powtórzony identyfikator polecenia.")
            WAITERS[request_id] = client
        try:
            write_native(request)
        except Exception:
            with LOCK:
                WAITERS.pop(request_id, None)
            raise
        threading.Timer(45, expire_waiter, args=(request_id,)).start()
    except Exception as error:
        send_client(client, {"ok": False, "error": str(error)})


def serve_socket(server: socket.socket) -> None:
    while True:
        try:
            client, _ = server.accept()
        except OSError:
            return
        threading.Thread(target=handle_client, args=(client,), daemon=True).start()


def verify_invoker() -> None:
    if len(sys.argv) >= 3 and sys.argv[-1] != ADDON_ID:
        raise RuntimeError("Odmowa uruchomienia dla nieautoryzowanego dodatku.")


def main() -> int:
    verify_invoker()
    path = socket_path()
    if path.exists():
        try:
            probe = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
            probe.settimeout(0.2)
            probe.connect(str(path))
        except OSError:
            path.unlink(missing_ok=True)
        else:
            probe.close()
            raise RuntimeError(f"Gniazdo jest już używane: {path}")

    server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    server.bind(str(path))
    os.chmod(path, 0o600)
    server.listen(8)
    threading.Thread(target=serve_socket, args=(server,), daemon=True).start()

    try:
        while True:
            message = read_native()
            if message is None:
                break
            request_id = str(message.get("id") or "")
            with LOCK:
                client = WAITERS.pop(request_id, None)
            if client is not None:
                send_client(client, message.get("result", message))
    finally:
        server.close()
        path.unlink(missing_ok=True)
        with LOCK:
            waiting = list(WAITERS.values())
            WAITERS.clear()
        for client in waiting:
            send_client(client, {"ok": False, "error": "Firefox lub dodatek zakończył połączenie."})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
