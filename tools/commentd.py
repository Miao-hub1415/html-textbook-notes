#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""段落批注试验：一次性收件箱服务。

页面 POST 一条批注 → 追加 comments.jsonl → 静默 IDLE 秒后把整批打到 stdout 并退出。
退出即"作业完成"，DSH 用后台作业完成通知唤醒 agent。

用法:
  python3 commentd.py --port 8767 --idle 15
  python3 commentd.py --port 8767 --stop-after 1     # 收到 1 条就立刻收批退出
"""
import argparse
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
PROCESSED = os.path.join(HERE, "processed.jsonl")
STATE = {"items": [], "stop": False, "last": None}


def emit_batch(reason: str) -> None:
    items = STATE["items"]
    print("=== commentd exit (%s) ===" % reason, flush=True)
    if not items:
        print("NO_COMMENTS", flush=True)
        return
    print("BATCH %d" % len(items), flush=True)
    for it in items:
        print("- file=%s pid=%s" % (it.get("file"), it.get("pid")), flush=True)
        print("  原文: %s" % (it.get("excerpt") or ""), flush=True)
        print("  批注: %s" % (it.get("text") or ""), flush=True)
    print("JSON " + json.dumps(items, ensure_ascii=False), flush=True)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json(self, code: int, obj) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/ping"):
            return self._json(200, {"ok": True, "queued": len(STATE["items"])})
        if self.path.startswith("/status"):
            processed = []
            try:
                with open(PROCESSED, encoding="utf-8") as f:
                    processed = [json.loads(line) for line in f if line.strip()]
            except FileNotFoundError:
                pass
            try:
                mtime = os.path.getmtime(ARGS.file)
            except OSError:
                mtime = 0
            return self._json(200, {
                "ok": True,
                "processed": processed[-500:],
                "mtime": mtime,
                "queued": len(STATE["items"]),
            })
        return self._json(404, {"ok": False})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b"{}"
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            return self._json(400, {"ok": False, "error": "bad json"})

        if self.path.startswith("/stop"):
            STATE["stop"] = True
            self._json(200, {"ok": True, "stopped": True})
            threading.Thread(target=_shutdown, args=("stop-requested",), daemon=True).start()
            return

        if self.path.startswith("/comments"):
            item = {
                "file": str(data.get("file", ""))[:200],
                "pid": str(data.get("pid", ""))[:40],
                "excerpt": str(data.get("excerpt", ""))[:300],
                "text": str(data.get("text", ""))[:4000],
                "ts": str(data.get("ts", ""))[:40],
            }
            if not item["pid"] or not item["text"]:
                return self._json(400, {"ok": False, "error": "pid/text required"})
            with open(os.path.join(HERE, "comments.jsonl"), "a", encoding="utf-8") as f:
                f.write(json.dumps(item, ensure_ascii=False) + "\n")
            STATE["items"].append(item)
            STATE["last"] = time.time()
            print("RECEIVED pid=%s" % item["pid"], flush=True)
            self._json(200, {"ok": True, "queued": len(STATE["items"])})
            if ARGS.stop_after and len(STATE["items"]) >= ARGS.stop_after:
                threading.Thread(target=_shutdown, args=("stop-after",), daemon=True).start()
            return

        return self._json(404, {"ok": False})

    def log_message(self, *a):
        pass


def _shutdown(reason: str) -> None:
    time.sleep(0.2)
    emit_batch(reason)
    sys.stdout.flush()
    os._exit(0)


def watchdog() -> None:
    while True:
        time.sleep(0.5)
        if not STATE["items"] or STATE["last"] is None:
            continue
        if time.time() - STATE["last"] >= ARGS.idle:
            _shutdown("idle-%ss" % ARGS.idle)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8767)
    ap.add_argument("--idle", type=int, default=15)
    ap.add_argument("--stop-after", type=int, default=0)
    ap.add_argument("--file", default=os.path.join(HERE, "demo.html"))
    ARGS = ap.parse_args()

    threading.Thread(target=watchdog, daemon=True).start()
    srv = ThreadingHTTPServer(("127.0.0.1", ARGS.port), Handler)
    print("LISTENING 127.0.0.1:%d" % ARGS.port, flush=True)
    srv.serve_forever()
