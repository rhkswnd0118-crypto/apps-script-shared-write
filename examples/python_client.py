"""
Python client example — POST to the Apps Script Web App.

Usage:
    export WEBAPP_URL="https://script.google.com/macros/s/.../exec"
    export WEBAPP_TOKEN="your-shared-token"
    python python_client.py "hello from python" --sender alice
"""

import argparse
import os
import sys
import urllib.parse
import urllib.request


def post_to_sheet(url: str, token: str, message: str, sender: str = "") -> dict:
    payload = urllib.parse.urlencode({
        "token": token,
        "message": message,
        "sender": sender,
    }).encode()

    req = urllib.request.Request(url, data=payload, method="POST")
    # Apps Script Web Apps redirect once; urllib follows 301 automatically.
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = resp.read().decode("utf-8")

    import json
    return json.loads(body)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("message", help="Message to log")
    parser.add_argument("--sender", default="python-client", help="Sender label")
    args = parser.parse_args()

    url = os.environ.get("WEBAPP_URL")
    token = os.environ.get("WEBAPP_TOKEN", "")
    if not url:
        print("Set WEBAPP_URL env var.", file=sys.stderr)
        return 2

    result = post_to_sheet(url, token, args.message, args.sender)
    print(result)
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
