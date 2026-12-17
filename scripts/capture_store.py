"""Capture localized screens from a disposable native build with sample jobs.

Both platforms require the isolated Metro preview catalog. Only images that
match the selected locale's sample titles are retained for review.
"""

import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import plistlib
import re
import subprocess
import tempfile
import time
from zipfile import ZipFile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = "dev.openings.mobile"
EXAMPLES = ROOT / "tests/store-preview/jobs.json"
ANDROID = ["adb", "-s", "emulator-5554"]
SIM = ["xcrun", "simctl"]
UNSAFE = re.compile(
    r"[$€£¥]|\b(?:salary|sal[áa]rio|salaire|gehalt|stipendio|remuneração|usd|brl|eur|gbp)\b"
    r"|\w+@[\w.-]+\.\w+|(?:\d[ ().+-]*){8,}|\b\d+[.,]?\d*\s*(?:k|mil)\b",
    re.IGNORECASE,
)


def run(*args, timeout=60, stderr=None):
    return subprocess.check_output(args, cwd=ROOT, timeout=timeout, stderr=stderr)


def validate_text(labels):
    for text in labels:
        if not UNSAFE.search(text):
            continue
        # German medium dates have eight digits separated only by dots.
        if re.fullmatch(r"\d{2}\.\d{2}\.\d{4}(?:, \d{2}:\d{2})?", text):
            datetime.strptime(text, "%d.%m.%Y, %H:%M" if "," in text else "%d.%m.%Y")
            continue
        raise ValueError("Review required before capturing this screen")


def example_titles():
    examples = json.loads(EXAMPLES.read_text())
    if set(examples) != {"en", "pt-BR", "es", "de", "fr", "it"}:
        raise ValueError("Missing sample locales")
    allowed = {}
    for locale, jobs in examples.items():
        titles = {job["title"] for job in jobs}
        if len(titles) != 4 or any(not title.strip() for title in titles):
            raise ValueError("Expected four distinct sample positions")
        if any(not job["companyName"].endswith(" Demo") or set(job) != {"title", "companyName", "role"} for job in jobs):
            raise ValueError("Use fictional employers and roles only")
        validate_text(titles | {job["companyName"] for job in jobs})
        allowed[locale] = titles
    return allowed


def require_example_bundle(data):
    if b"Luniva Demo" not in data:
        raise ValueError("Missing the fictional catalog in the app bundle")


def android_nodes():
    path = "/sdcard/openings-screen.xml"
    run(*ANDROID, "shell", "rm", "-f", path)
    try:
        run(*ANDROID, "shell", "uiautomator", "dump", path, timeout=15)
        root = ET.fromstring(run(*ANDROID, "exec-out", "cat", path))
    except (ET.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
        # The foreground window may be changing. Retry through the bounded poll.
        return
    for node in root.iter("node"):
        if node.get("package") != BUNDLE:
            continue
        x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", node.get("bounds")))
        for label in [node.get("content-desc"), node.get("text")]:
            if label and x1 < x2 and y1 < y2:
                yield label.strip(), ((x1 + x2) // 2, (y1 + y2) // 2)


def ios_nodes(udid):
    try:
        nodes = json.loads(run("idb", "ui", "describe-all", "--json", "--udid", udid,
                               timeout=90, stderr=subprocess.PIPE))
    except subprocess.TimeoutExpired:
        return
    except subprocess.CalledProcessError as error:
        if b"no frontmost application" not in (error.stderr or b"").lower():
            raise
        return
    for node in nodes:
        label, frame = node.get("AXLabel"), node.get("frame")
        if label and frame and frame["width"] > 0 and frame["height"] > 0:
            yield label.strip(), tuple(int(frame[a] + frame[b] / 2) for a, b in (("x", "width"), ("y", "height")))


def capture_pair(folder, device, strings, example_jobs, nodes, tap, screenshot):
    folder.mkdir(parents=True, exist_ok=True)
    prefix = strings["jobs"]["viewDetails"] + ": "
    decline = {strings[key]["decline"] for key in ("analyticsConsent", "notificationConsent")}
    selected = None
    stable = None
    screen = {}
    deadline = time.monotonic() + 300
    for _ in range(36):
        if time.monotonic() >= deadline:
            break
        time.sleep(2)
        screen = dict(nodes())
        dismissed = decline.intersection(screen)
        if dismissed:
            tap(*screen[next(iter(sorted(dismissed)))])
            stable = None
            continue
        if not screen or screen != stable:
            stable = screen
            continue
        validate_text(screen)
        if selected is None:
            cards = [(label[len(prefix):], point) for label, point in screen.items() if label.startswith(prefix)]
            if not cards:
                continue
            if any(title not in example_jobs for title, _ in cards):
                raise ValueError("Unexpected listing outside the sample catalog")
            selected, point = min(cards, key=lambda card: card[1][1])
            screenshot(folder / f"01-{device}-Jobs.png")
            tap(*point)
        elif selected in screen and strings["jobs"]["detailsTitle"] in screen:
            screenshot(folder / f"02-{device}-Details.png")
            return
    stage = "list" if selected is None else "details"
    raise RuntimeError(f"{device} {folder.name}: expected {stage}, found {len(screen)} labels")


def android(folder, messages, allowed):
    if os.getenv("GITHUB_ACTIONS") != "true" or os.getenv("RUNNER_ENVIRONMENT") != "github-hosted":
        raise RuntimeError("Android capture requires a fresh hosted runner")
    apk = ROOT / "android/app/build/outputs/apk/storePreview/app-storePreview.apk"
    with ZipFile(apk) as archive:
        require_example_bundle(archive.read("assets/index.android.bundle"))
    for locale, key in (("en-US", "en"), ("pt-BR", "pt-BR"), ("es-ES", "es"), ("fr-FR", "fr"), ("de-DE", "de"), ("it-IT", "it")):
        print(f"Capturing Android {locale}", flush=True)
        run(*ANDROID, "shell", "am", "force-stop", BUNDLE)
        run(*ANDROID, "shell", "cmd", "locale", "set-app-locales", BUNDLE, "--user", "0", "--locales", locale)
        run(*ANDROID, "shell", "am", "start", "-W", "-n", BUNDLE + "/.MainActivity")
        capture_pair(folder / locale, "Phone", messages[key], allowed[key], android_nodes,
                     lambda x, y: run(*ANDROID, "shell", "input", "tap", str(x), str(y)),
                     lambda path: path.write_bytes(run(*ANDROID, "exec-out", "screencap", "-p")))


def preview_devices(available, requested=None):
    selected = []
    for family, pattern in (("iPhone", r"iPhone (\d+) Pro Max"), ("iPad", r"iPad Pro 13-inch \(M(\d+)\)")):
        if requested and requested != family:
            continue
        supported = [(int(match[1]), row["deviceTypeIdentifier"]) for row in available
                     if (match := re.fullmatch(pattern, row["name"])) and row.get("deviceTypeIdentifier")]
        if not supported:
            raise ValueError(f"No supported {family} simulator is installed")
        selected.append((family, max(supported)[1]))
    return selected


def launch_preview(udid, locale):
    # A cold simulator can finish booting before SpringBoard can launch the app.
    command = (*SIM, "launch", "--terminate-running-process", udid, BUNDLE,
               "-AppleLanguages", f'("{locale}")', "-AppleLocale", locale.replace("-", "_"))
    try:
        run(*command, timeout=300)
    except subprocess.TimeoutExpired:
        print(f"Retrying slow simulator launch for {locale}", flush=True)
        run(*command, timeout=300)


def ios(folder, messages, allowed, requested):
    app = ROOT / "build/ios-verify/Build/Products/Release-iphonesimulator/Openings.app"
    require_example_bundle((app / "main.jsbundle").read_bytes())
    metadata = plistlib.loads((app / "Info.plist").read_bytes())
    config = json.loads((ROOT / "app.json").read_text())["expo"]
    if (metadata["CFBundleIdentifier"] != BUNDLE or metadata["CFBundleShortVersionString"] != config["version"]
            or metadata["CFBundleVersion"] != config["ios"]["buildNumber"]):
        raise ValueError("The simulator app is not the current release candidate")
    devices = json.loads(run(*SIM, "list", "devices", "available", "--json"))["devices"]
    available = [row for runtime, items in devices.items() if ".iOS-" in runtime for row in items]
    for device, kind in preview_devices(available, requested):
        udid = run(*SIM, "create", "Openings Preview " + device, kind).decode().strip()
        if not re.fullmatch(r"[0-9A-Fa-f-]{36}", udid):
            raise RuntimeError("Unexpected simulator identifier")
        try:
            run(*SIM, "boot", udid)
            run(*SIM, "bootstatus", udid, "-b", timeout=900)
            run(*SIM, "install", udid, app, timeout=600)
            for locale, key in (("en-US", "en"), ("pt-BR", "pt-BR"), ("es-ES", "es")):
                print(f"Capturing {device} {locale}", flush=True)
                launch_preview(udid, locale)
                capture_pair(folder / locale, device, messages[key], allowed[key], lambda: ios_nodes(udid),
                             lambda x, y: run("idb", "ui", "tap", "--udid", udid, str(x), str(y)),
                             lambda path: run(*SIM, "io", udid, "screenshot", path))
        finally:
            try:
                run(*SIM, "delete", udid, timeout=180)
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
                print(f"Could not delete temporary {device} simulator before runner disposal")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("platform", choices=("android", "ios"))
    parser.add_argument("--device", choices=("iPhone", "iPad"))
    args = parser.parse_args()
    platform = args.platform
    if (platform == "ios") != bool(args.device):
        parser.error("Select a single device for iOS only")
    target = ROOT / "build/store-previews" / platform
    if target.exists():
        raise SystemExit("Review and move existing previews before capturing again")
    target.parent.mkdir(parents=True, exist_ok=True)
    strings = json.loads(run("node", "--input-type=module", "-e",
                             "import {messages} from './src/i18n/messages.ts'; console.log(JSON.stringify(messages))"))
    current = example_titles()
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        stage = Path(tmp) / platform
        if platform == "android":
            android(stage, strings, current)
        else:
            ios(stage, strings, current, args.device)
        captures = list(stage.rglob("*.png"))
        expected = 12 if platform == "android" else 6
        if len(captures) != expected or any(path.read_bytes()[:8] != b"\x89PNG\r\n\x1a\n" for path in captures):
            raise ValueError(f"Expected {expected} complete PNG previews")
        stage.rename(target)
    print(f"Captured {len(list(target.rglob('*.png')))} screenshots for local review")
