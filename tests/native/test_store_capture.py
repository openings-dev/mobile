import json
from pathlib import Path
import re
import unittest
from unittest.mock import patch
import sys
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import capture_store as capture


class StoreCaptureTest(unittest.TestCase):
    def test_candidate_versions_match_native_projects_and_release_notes(self):
        config = json.loads((ROOT / "app.json").read_text())["expo"]
        version = config["version"]
        self.assertEqual(json.loads((ROOT / "package.json").read_text())["version"], version)
        lock = json.loads((ROOT / "package-lock.json").read_text())
        self.assertEqual([lock["version"], lock["packages"][""]["version"]], [version, version])
        project = (ROOT / "ios/Openings.xcodeproj/project.pbxproj").read_text()
        self.assertEqual(set(re.findall(r"MARKETING_VERSION = ([^;]+);", project)), {version})
        self.assertEqual(set(re.findall(r"CURRENT_PROJECT_VERSION = ([^;]+);", project)), {config["ios"]["buildNumber"]})
        gradle = (ROOT / "android/app/build.gradle").read_text()
        code = str(config["android"]["versionCode"])
        self.assertIn(f'System.getenv("ANDROID_VERSION_NAME") ?: "{version}"', gradle)
        self.assertIn(f'System.getenv("ANDROID_VERSION_CODE") ?: "{code}"', gradle)
        for locale in ("en-US", "pt-BR", "es-ES", "de-DE", "fr-FR", "it-IT"):
            notes = ROOT / "fastlane/metadata/android" / locale / "changelogs" / (code + ".txt")
            self.assertTrue(0 < len(notes.read_text().strip()) <= 500)
            if locale in ("en-US", "pt-BR", "es-ES"):
                self.assertEqual(notes.read_text(), (ROOT / "fastlane/metadata/ios" / locale / "release_notes.txt").read_text())

    def test_manual_preview_never_uses_distribution_credentials_or_uploads_an_app(self):
        workflow = (ROOT / ".github/workflows/store-previews.yml").read_text()
        self.assertIn("workflow_dispatch:", workflow)
        self.assertIn("github.event.repository.private == false", workflow)
        self.assertIn("contents: read", workflow)
        self.assertNotRegex(workflow, r"secrets\.|\bschedule:|\bpush:|\bpull_request:|:assembleRelease|\.aab|fastlane|upload_to")
        self.assertIn("capture_store.py android", workflow)
        self.assertIn("build/store-previews/android/", workflow)
        for ref in re.findall(r"uses: (\S+)", workflow):
            self.assertRegex(ref, r"@[a-f0-9]{40}$")

    def test_android_emulator_reports_early_exit_and_uses_the_created_device(self):
        workflow = (ROOT / ".github/workflows/store-previews.yml").read_text()
        self.assertIn('export ANDROID_AVD_HOME="$RUNNER_TEMP/avd"', workflow)
        self.assertIn("emulator -list-avds", workflow)
        self.assertIn("-gpu software", workflow)
        self.assertNotIn("swiftshader_indirect", workflow)
        self.assertIn('kill -0 "$pid"', workflow)
        self.assertIn('tail -80 "$log"', workflow)
        self.assertIn("sys.boot_completed", workflow)
        self.assertNotIn("wait-for-device", workflow)

    def test_german_dates_are_not_contact_numbers(self):
        capture.validate_text(["16.12.2026", "16.12.2026, 12:15"])
        for label in ("31.02.2026", "16.12.2026, 25:81", "16122026", "16.12.2026 44990000"):
            with self.assertRaises(ValueError):
                capture.validate_text([label])

    @patch("capture_store.run")
    def test_android_ignores_transient_dumps_and_never_reuses_old_xml(self, run):
        run.side_effect = [b"", b"ERROR: null root node", b""]
        self.assertEqual(list(capture.android_nodes()), [])
        self.assertEqual(run.call_args_list[0].args[-3:], ("rm", "-f", "/sdcard/openings-screen.xml"))
        run.side_effect = [b"", b"ok", b'<hierarchy><node package="dev.openings.mobile" bounds="[0,0][6,4]" text="QA"/></hierarchy>']
        self.assertEqual(list(capture.android_nodes()), [("QA", (3, 2))])

    def test_capture_only_accepts_the_local_fictional_catalog(self):
        script = (ROOT / "scripts/capture_store.py").read_text()
        self.assertNotRegex(script, r"urlopen|https?://|first_page\(")
        fixtures = capture.example_titles()
        self.assertEqual(set(fixtures), {"en", "pt-BR", "es", "de", "fr", "it"})
        self.assertIn("Desenvolvedor(a) React Native", fixtures["pt-BR"])
        self.assertNotIn("React Native Developer", fixtures["pt-BR"])
        self.assertTrue(all(len(titles) == 4 for titles in fixtures.values()))
        for label in ("USD 9999", "contact@example.net", "Salário", "+55 11 99999-9999"):
            with self.assertRaises(ValueError):
                capture.validate_text([label])

    def test_android_preview_requires_the_dedicated_build_and_saved_bundle_marker(self):
        workflow = (ROOT / ".github/workflows/store-previews.yml").read_text()
        self.assertIn("OPENINGS_STORE_PREVIEW: android", workflow)
        self.assertIn("store-preview-isolation.test.cjs", workflow)
        self.assertNotIn("live catalog", workflow)
        capture.require_example_bundle(b"metadata Luniva Demo offline")
        with self.assertRaises(ValueError):
            capture.require_example_bundle(b"production bundle")

    @patch("capture_store.run")
    def test_slow_simulator_gets_one_bounded_launch_retry_with_the_same_locale(self, run):
        timeout = subprocess.TimeoutExpired("xcrun", 300)
        run.side_effect = [timeout, b"launched"]
        capture.launch_preview("simulator", "pt-BR")
        self.assertEqual(run.call_count, 2)
        first, second = run.call_args_list
        self.assertEqual(first, second)
        self.assertEqual(first.kwargs["timeout"], 300)
        self.assertIn("--terminate-running-process", first.args)
        self.assertIn('("pt-BR")', first.args)
        self.assertIn("pt_BR", first.args)
        run.reset_mock()
        run.side_effect = timeout
        with self.assertRaises(subprocess.TimeoutExpired):
            capture.launch_preview("simulator", "en-US")
        self.assertEqual(run.call_count, 2)
        run.reset_mock()
        run.side_effect = subprocess.CalledProcessError(1, "xcrun")
        with self.assertRaises(subprocess.CalledProcessError):
            capture.launch_preview("simulator", "en-US")
        self.assertEqual(run.call_count, 1)

    @patch("capture_store.run")
    def test_cold_ios_accessibility_tree_only_retries_transient_errors(self, run):
        run.side_effect = [
            subprocess.CalledProcessError(1, "idb", stderr=b"The simulator's accessibility service named no frontmost application"),
            subprocess.TimeoutExpired("idb", 90),
            b'[{"AXLabel":"Test","frame":{"x":0,"y":0,"width":12,"height":6}}]',
            subprocess.CalledProcessError(1, "idb", stderr=b"Invalid argument"),
        ]
        self.assertEqual(list(capture.ios_nodes("device")), [])
        self.assertEqual(list(capture.ios_nodes("device")), [])
        self.assertEqual(list(capture.ios_nodes("device")), [("Test", (6, 3))])
        with self.assertRaises(subprocess.CalledProcessError):
            list(capture.ios_nodes("device"))

    def test_ios_captures_each_family_independently(self):
        available = [{"name": "iPhone 18 Pro Max", "deviceTypeIdentifier": "large"}]
        self.assertEqual(capture.preview_devices(available, "iPhone"), [("iPhone", "large")])
        with self.assertRaises(ValueError):
            capture.preview_devices(available, "iPad")
        workflow = (ROOT / ".github/workflows/ios-store-previews.yml").read_text()
        for guard in ("fail-fast: false", "device: [iPhone, iPad]", "--device", "ios-store-previews-${{ matrix.device }}"):
            self.assertIn(guard, workflow)

    def test_prefers_latest_available_large_simulators(self):
        available = [{"name": "iPhone 16 Pro Max", "deviceTypeIdentifier": "small"},
                     {"name": "iPhone 18 Pro Max", "deviceTypeIdentifier": "large"},
                     {"name": "iPad Pro 13-inch (M5)", "deviceTypeIdentifier": "tablet"}]
        self.assertEqual(capture.preview_devices(available), [("iPhone", "large"), ("iPad", "tablet")])
        with self.assertRaises(ValueError):
            capture.preview_devices(available[:1])

    @patch("capture_store.time.sleep")
    def test_only_fictional_listings_are_captured_after_prompts_are_declined(self, _sleep):
        copy = {"analyticsConsent": {"decline": "Decline"}, "notificationConsent": {"decline": "Later"},
                "jobs": {"viewDetails": "View", "detailsTitle": "Details"}}
        listing = {"View: QA": (5, 5)}
        details = {"QA": (4, 2), "Details": (1, 1)}
        screens = iter([{"Decline": (1, 2)}, {"Later": (2, 3)}, listing, listing, details, details])
        taps, saved = [], []
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            capture.capture_pair(folder, "Phone", copy, {"QA"}, lambda: next(screens),
                                 lambda x, y: taps.append((x, y)), lambda path: saved.append(path.name))
            self.assertEqual(taps, [(1, 2), (2, 3), (5, 5)])
            self.assertEqual(saved, ["01-Phone-Jobs.png", "02-Phone-Details.png"])
            with self.assertRaises(ValueError):
                capture.capture_pair(folder, "Phone", copy, {"Other"}, lambda: listing,
                                     lambda *_: self.fail("Unexpected tap"), lambda _: self.fail("Unexpected image"))


if __name__ == "__main__":
    unittest.main()
