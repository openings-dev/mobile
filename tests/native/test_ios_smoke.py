import importlib.util
from pathlib import Path
import plistlib
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("smoke", Path(__file__).resolve().parents[2] / "scripts/smoke-ios-simulator.py")
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)


class SimulatorSmokeTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.app = self.root / "Example.app"
        self.app.mkdir()
        (self.app / "Info.plist").write_bytes(plistlib.dumps({"CFBundleExecutable": "Example", "CFBundleIdentifier": "test.example"}))

    def test_unsigned_app_is_rejected_before_simulator_installation(self):
        failure = subprocess.CalledProcessError(1, ["codesign"], stderr="invalid signature")
        with patch.object(smoke.subprocess, "run", side_effect=failure) as run, patch.object(smoke.subprocess, "check_output") as output:
            with self.assertRaises(subprocess.CalledProcessError):
                smoke.run_smoke("test.example", self.app, self.root / "build")
        self.assertEqual(run.call_args.args[0][:4], ["codesign", "--verify", "--deep", "--strict"])
        output.assert_not_called()

    def test_diagnostic_timeout_does_not_hide_the_launch_crash(self):
        def run(command, **options):
            if "screenshot" in command or "log" in command:
                raise subprocess.TimeoutExpired(command, options.get("timeout", 1))
            return subprocess.CompletedProcess(command, 0, stdout="", stderr="")
        devices = '{"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-27-1":[{"name":"iPhone Test","udid":"synthetic-device","state":"Booted"}]}}'
        with patch.object(smoke.subprocess, "run", side_effect=run), patch.object(smoke.subprocess, "check_output", side_effect=[devices, "test.example: 123\n"]), patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill", side_effect=ProcessLookupError("application terminated")):
            with self.assertRaisesRegex(ProcessLookupError, "application terminated"):
                smoke.run_smoke("test.example", self.app, self.root / "build")
        error = (self.root / "build/ios-smoke/failure.txt").read_text()
        self.assertIn("ProcessLookupError", error)
        self.assertIn("application terminated", error)
        self.assertIn("TimeoutExpired", (self.root / "build/ios-smoke/diagnostics-errors.txt").read_text())

    def test_slow_initial_boot_has_a_bounded_ten_minute_budget(self):
        def run(command, **options):
            if "bootstatus" in command and options["timeout"] < 600:
                raise subprocess.TimeoutExpired(command, options["timeout"])
            return subprocess.CompletedProcess(command, 0, stdout="", stderr="")
        devices = '{"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-26-6":[{"name":"iPhone Test","udid":"synthetic-device","state":"Shutdown"}]}}'
        with patch.object(smoke.subprocess, "run", side_effect=run), patch.object(smoke.subprocess, "check_output", side_effect=[devices, "test.example: 123\n"]), patch.object(smoke, "wait_for_interface") as interface, patch.object(smoke, "collect_diagnostics"):
            smoke.run_smoke("test.example", self.app, self.root / "build")
        interface.assert_called_once()

    def test_boot_failure_is_preserved_and_never_launches_app(self):
        failure = subprocess.TimeoutExpired(["xcrun", "simctl", "bootstatus"], 600)
        def run(command, **options):
            if "bootstatus" in command:
                raise failure
            return subprocess.CompletedProcess(command, 0, stdout="", stderr="")
        devices = '{"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-26-6":[{"name":"iPhone Test","udid":"synthetic-device","state":"Shutdown"}]}}'
        with patch.object(smoke.subprocess, "run", side_effect=run), patch.object(smoke.subprocess, "check_output", return_value=devices) as output, patch.object(smoke, "collect_diagnostics") as diagnostics:
            with self.assertRaises(subprocess.TimeoutExpired) as raised:
                smoke.run_smoke("test.example", self.app, self.root / "build")
        self.assertIs(raised.exception, failure)
        output.assert_called_once()
        diagnostics.assert_called_once()
        self.assertIn("bootstatus", (self.root / "build/ios-smoke/failure.txt").read_text())

    def test_bundle_mismatch_is_rejected_without_running_commands(self):
        with patch.object(smoke.subprocess, "run") as run:
            with self.assertRaisesRegex(ValueError, "bundle identifier"):
                smoke.run_smoke("test.different", self.app, self.root / "build")
        run.assert_not_called()

    def test_process_alive_with_blank_screen_never_passes_readiness(self):
        with patch.object(smoke, "read_screen_text", return_value=["9:41"], create=True), patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill"):
            with self.assertRaisesRegex(RuntimeError, "interface"):
                smoke.wait_for_interface("device", 123, self.root / "screen.png", Path("reader"), attempts=2)

    def test_current_search_screen_with_notification_prompt_is_ready(self):
        visible = ["Star on GitHub", "Jobs", "Job title, stack or company", "7 days",
                   "51 jobs", "Most recent", "New job alerts", "Not now"]
        with patch.object(smoke, "read_screen_text", return_value=visible), patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill"):
            smoke.wait_for_interface("device", 123, self.root / "screen.png", Path("reader"), attempts=1)

    def test_search_does_not_depend_on_remote_jobs_or_a_specific_result_count(self):
        for visible in (["Jobs", "Job title, stack or…", "Most recent"],
                        ["Star on GitHub", "7 days", "1 job"]):
            with self.subTest(visible=visible), patch.object(smoke, "read_screen_text", return_value=visible), patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill"):
                smoke.wait_for_interface("device", 123, self.root / "screen.png", Path("reader"), attempts=1)

    def test_header_alone_or_an_error_is_not_a_ready_search_screen(self):
        for visible in (["Star on GitHub", "Jobs", "New job alerts"],
                        ["Job title, stack or company", "7 days"],
                        ["7 days", "0 jobs", "Most recent", "The public Openings data could not be loaded.", "Try again"],
                        ["Job title, stack or company", "Most recent", "Openings could not start"]):
            with self.subTest(visible=visible), patch.object(smoke, "read_screen_text", return_value=visible), patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill"):
                with self.assertRaisesRegex(RuntimeError, "interface"):
                    smoke.wait_for_interface("device", 123, self.root / "screen.png", Path("reader"), attempts=1)

    def test_waits_for_navigation_after_initial_loading_screen(self):
        loading = ["Jobs", "7 days", "0 jobs", "Most recent", "Loading public data…"]
        ready = ["Jobs", "Remote", "7 days", "Most recent"]
        with patch.object(smoke, "read_screen_text", side_effect=[loading, ready]) as screen, patch.object(smoke.time, "sleep"), patch.object(smoke.os, "kill") as alive:
            smoke.wait_for_interface("device", 123, self.root / "screen.png", Path("reader"), attempts=2)
        self.assertEqual(screen.call_count, 2)
        self.assertEqual(alive.call_count, 2)


if __name__ == "__main__":
    unittest.main()
