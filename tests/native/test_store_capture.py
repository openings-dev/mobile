import json
from pathlib import Path
import re
import unittest
from unittest.mock import patch
import sys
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

    def test_capture_requires_live_factual_titles_and_safe_labels(self):
        job = {"title": "Android Engineer", "factualVersion": 1, "issueState": "open", "sourceType": "github-issue"}
        self.assertEqual(capture.titles([job]), {"Android Engineer"})
        for change in ({"publicationHold": True}, {"salary": {}}, {"issueState": "closed"},
                       {"title": "Android Engineer $9k"}, {"factualVersion": 0}):
            with self.assertRaises(ValueError):
                capture.titles([{**job, **change}])
        with self.assertRaises(ValueError):
            capture.titles([])
        for label in ("USD 9999", "contact@example.net", "Salário", "+55 11 99999-9999"):
            with self.assertRaises(ValueError):
                capture.validate_text([label])


    @patch("capture_store.time.sleep")
    def test_only_current_listings_are_captured_after_prompts_are_declined(self, _sleep):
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
