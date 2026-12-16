"""Guards for the simulator-only, credential-free listing preview."""
from pathlib import Path
from shutil import copyfile
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import prepare_ios_store_preview as preview


class IOSPreviewTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name).resolve() / "ios-store-preview"
        self.env = dict(GITHUB_ACTIONS="true", RUNNER_ENVIRONMENT="github-hosted",
                        GITHUB_REPOSITORY="openings-dev/mobile", GITHUB_REF="refs/heads/main",
                        GITHUB_EVENT_NAME="workflow_dispatch", RUNNER_TEMP=str(self.folder.parent))
        for path in (preview.PROJECT, preview.DELEGATE, *preview.VERSION_CHECKS):
            (self.folder / path).parent.mkdir(exist_ok=True, parents=True)
            copyfile(ROOT / path, self.folder / path)

    def test_only_disposable_unsigned_preview_can_be_modified(self):
        for key in self.env:
            with self.subTest(key=key), self.assertRaises(ValueError):
                preview.prepare(self.folder, {**self.env, key: "invalid"})
        for path in (".git", ".env", "ios/Openings/GoogleService-Info.plist"):
            blocked = self.folder / path
            blocked.touch()
            with self.subTest(path=path), self.assertRaises(ValueError):
                preview.prepare(self.folder, self.env)
            blocked.unlink()
        self.assertEqual((ROOT / preview.DELEGATE).read_bytes(), (self.folder / preview.DELEGATE).read_bytes())

    def test_staged_app_skips_firebase_store_lookups_and_symbol_uploads(self):
        preview.prepare(self.folder, self.env)
        self.assertNotIn("FirebaseApp.configure()", (self.folder / preview.DELEGATE).read_text())
        project = (self.folder / preview.PROJECT).read_text()
        self.assertNotIn("GoogleService-Info.plist", project)
        self.assertNotIn("upload-symbols", project)
        self.assertIn("Embed Firebase SPM Frameworks", project)
        for path in preview.VERSION_CHECKS:
            self.assertIn("isProduction: ProductionStatus = () => false", (self.folder / path).read_text())

    def test_only_public_manual_simulator_build_and_temporary_png_output(self):
        workflow = (ROOT / ".github/workflows/ios-store-previews.yml").read_text()
        for guard in ("workflow_dispatch:", "github.repository == 'openings-dev/mobile'",
                      "github.event.repository.private == false", "github.ref == 'refs/heads/main'",
                      "contents: read", "persist-credentials: false", "runs-on: xcode-27",
                      "OPENINGS_STORE_PREVIEW=ios", "iphonesimulator", "CODE_SIGNING_ALLOWED=NO",
                      "scripts/capture_store.py ios", "build/store-previews/ios/**/*.png", "retention-days: 1"):
            self.assertIn(guard, workflow)
        self.assertNotRegex(workflow, r"secrets\.|\bschedule:|\bpush:|\bpull_request:|fastlane|\.ipa\b|testflight|apple-id")


if __name__ == "__main__":
    unittest.main()
