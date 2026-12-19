#!/usr/bin/env python3
"""DON'T PRESS THE BUTTON - build, products, publish and cloud tests, no Studio needed.

Usage (from the project folder):
    python3 tools/roblox.py build      # build/DontPressTheButton.rbxlx with Rojo
    python3 tools/roblox.py products   # create missing developer products / game passes
    python3 tools/roblox.py publish    # build, then publish the place (Open Cloud)
    python3 tools/roblox.py test       # run tests/smoke.luau in a Roblox cloud server
    python3 tools/roblox.py deploy     # products + publish + test

Configuration:
    deploy.json            {"universeId": ..., "placeId": ...}
    ROBLOX_API_KEY         Open Cloud API key (in Claude Code cloud sessions the
                           network proxy adds the real key; any placeholder works)
    ROJO                   path to the rojo binary (default: "rojo" on PATH)
"""

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://apis.roblox.com"
BUILD_FILE = os.path.join(ROOT, "build", "DontPressTheButton.rbxlx")
ITEMS_FILE = os.path.join(ROOT, "src", "ReplicatedStorage", "ShopItems.json")
IDS_FILE = os.path.join(ROOT, "src", "ReplicatedStorage", "ProductIds.json")
TEST_FILE = os.path.join(ROOT, "tests", "smoke.luau")


def fail(message):
    print("ERROR: " + message)
    sys.exit(1)


def load_json(path):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def config():
    path = os.path.join(ROOT, "deploy.json")
    data = load_json(path)
    if not data.get("universeId") or not data.get("placeId"):
        fail("Fill in universeId and placeId in deploy.json first.")
    return int(data["universeId"]), int(data["placeId"])


def api_key():
    return os.environ.get("ROBLOX_API_KEY", "injected-by-proxy")


def request(method, path, body=None, content_type=None):
    url = path if path.startswith("http") else API + path
    headers = {"x-api-key": api_key(), "User-Agent": "dont-press-the-button-tools"}
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as response:
            raw = response.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")
        fail(f"{method} {url} -> HTTP {error.code}: {detail[:800]}")


def multipart(fields, files=None):
    boundary = "----dptb" + uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode("utf-8")
        )
    for name, (filename, data, mime) in (files or {}).items():
        header = (
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'
            f"Content-Type: {mime}\r\n\r\n"
        ).encode("utf-8")
        parts.append(header + data + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


# ---------------------------------------------------------------- build
def build():
    rojo = os.environ.get("ROJO", "rojo")
    os.makedirs(os.path.dirname(BUILD_FILE), exist_ok=True)
    result = subprocess.run([rojo, "build", ROOT, "-o", BUILD_FILE], capture_output=True, text=True)
    if result.returncode != 0:
        fail("rojo build failed:\n" + result.stdout + result.stderr)
    print(f"Built {os.path.relpath(BUILD_FILE, ROOT)} ({os.path.getsize(BUILD_FILE)} bytes)")


# ---------------------------------------------------------------- products
def list_all(path, key):
    found, token = [], None
    while True:
        query = "?pageSize=50" + (f"&pageToken={token}" if token else "")
        page = request("GET", path + query)
        found.extend(page.get(key, []))
        token = page.get("nextPageToken")
        if not token:
            return found


def products():
    universe, _ = config()
    items = load_json(ITEMS_FILE)
    ids = load_json(IDS_FILE)
    base_products = f"/developer-products/v2/universes/{universe}/developer-products"
    base_passes = f"/game-passes/v1/universes/{universe}/game-passes"

    existing_products = {p["name"]: p["productId"] for p in list_all(base_products + "/creator", "developerProducts")}
    existing_passes = {p["name"]: p["gamePassId"] for p in list_all(base_passes + "/creator", "gamePasses")}

    for item in items:
        is_product = item["Kind"] == "Consumable"
        group = "DeveloperProducts" if is_product else "GamePasses"
        if ids[group].get(item["Key"]):
            print(f"= {item['Name']}: already set ({ids[group][item['Key']]})")
            continue

        existing = (existing_products if is_product else existing_passes).get(item["Name"])
        if existing:
            ids[group][item["Key"]] = existing
            print(f"= {item['Name']}: found on Roblox ({existing})")
            continue

        body, content_type = multipart(
            {
                "name": item["Name"],
                "description": item["Description"],
                "isForSale": "true",
                "price": str(item["RobuxPrice"]),
            }
        )
        created = request("POST", base_products if is_product else base_passes, body, content_type)
        new_id = created.get("productId") if is_product else created.get("gamePassId")
        if not new_id:
            fail(f"No id returned for {item['Name']}: {created}")
        ids[group][item["Key"]] = new_id
        print(f"+ {item['Name']}: created ({new_id}) at {item['RobuxPrice']} Robux")

    with open(IDS_FILE, "w", encoding="utf-8") as handle:
        json.dump(ids, handle, indent=2)
        handle.write("\n")
    print("Saved " + os.path.relpath(IDS_FILE, ROOT))


# ---------------------------------------------------------------- publish
def publish():
    _, place = config()
    build()
    with open(BUILD_FILE, "rb") as handle:
        place_file = handle.read()

    body, content_type = multipart(
        {"request": json.dumps({"assetId": place, "assetType": "Place", "published": True})},
        {"fileContent": ("place.rbxlx", place_file, "application/xml")},
    )
    operation = request("PATCH", f"/assets/v1/assets/{place}", body, content_type)
    path = operation.get("path")
    if not path:
        fail(f"Unexpected answer: {operation}")

    for _ in range(60):
        status = request("GET", f"/assets/v1/{path}")
        if status.get("done"):
            if "error" in status:
                fail(f"Publish failed: {status['error']}")
            response = status.get("response", {})
            print(f"Published version {response.get('revisionId')} (published={response.get('isPublished')})")
            return
        time.sleep(2)
    fail("Publish is still processing after 2 minutes; check the Creator Dashboard.")


# ---------------------------------------------------------------- cloud tests
def test():
    universe, place = config()
    with open(TEST_FILE, encoding="utf-8") as handle:
        script = handle.read()

    task = request(
        "POST",
        f"/cloud/v2/universes/{universe}/places/{place}/luau-execution-session-tasks",
        json.dumps({"script": script, "timeout": "280s"}).encode("utf-8"),
        "application/json",
    )
    path = task["path"]
    print("Test task started, waiting for the result...")

    while task.get("state") not in ("COMPLETE", "FAILED", "CANCELLED"):
        time.sleep(5)
        task = request("GET", f"/cloud/v2/{path}")

    logs = request("GET", f"/cloud/v2/{path}/logs")
    for chunk in logs.get("luauExecutionSessionTaskLogs", []):
        for line in chunk.get("messages", []):
            print("  " + str(line))

    if task["state"] != "COMPLETE":
        fail(f"Test task {task['state']}: {task.get('error')}")

    output = (task.get("output") or {}).get("results") or [{}]
    summary = output[0] if output else {}
    failures = summary.get("failures", "?")
    print(f"Result: {failures} failure(s)")
    if failures != 0:
        sys.exit(1)


def main():
    commands = {"build": build, "products": products, "publish": publish, "test": test}
    if len(sys.argv) != 2 or sys.argv[1] not in list(commands) + ["deploy"]:
        print(__doc__)
        sys.exit(2)

    if sys.argv[1] == "deploy":
        products()
        publish()
        test()
    else:
        commands[sys.argv[1]]()


if __name__ == "__main__":
    main()
