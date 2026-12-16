"""Prepare only a git archive in the hosted runner's temporary directory."""
import os
from pathlib import Path

PROJECT = "ios/Openings.xcodeproj/project.pbxproj"
DELEGATE = "ios/Openings/AppDelegate.swift"
VERSION_CHECKS = ("src/services/versioning/app-versioning.service.ts",
                  "src/services/versioning/store-update.provider.ts")


def replace_once(text, original, replacement):
    if text.count(original) != 1:
        raise ValueError("Unexpected native or update configuration")
    return text.replace(original, replacement)


def prepare(root, env):
    if (env.get("GITHUB_ACTIONS") != "true" or env.get("RUNNER_ENVIRONMENT") != "github-hosted"
            or env.get("GITHUB_REPOSITORY") != "openings-dev/mobile"
            or env.get("GITHUB_REF") != "refs/heads/main" or env.get("GITHUB_EVENT_NAME") != "workflow_dispatch"
            or root.resolve() != Path(env["RUNNER_TEMP"]).resolve() / "ios-store-preview"
            or (root / ".git").exists() or (root / ".env").exists()
            or any((root / directory / "GoogleService-Info.plist").exists() for directory in ("", "ios", "ios/Openings"))):
        raise ValueError("Only an isolated public CI archive without service configuration is allowed")

    # Keep the SDK linked for native parity. Omit the plist, startup and Crashlytics uploader.
    project = (root / PROJECT).read_text()
    uploader = [line for line in project.splitlines() if "shellScript =" in line and "SPM_UPLOAD_SYMBOLS" in line]
    if len(uploader) != 1:
        raise ValueError("Unexpected Crashlytics upload phase")
    project = project.replace(uploader[0], '\t\t\tshellScript = "exit 0";')
    resource = "/* GoogleService-Info.plist"
    if project.count(resource) != 5:
        raise ValueError("Unexpected Firebase resource references")
    project = "".join(line for line in project.splitlines(keepends=True) if resource not in line)
    if "GoogleService-Info.plist" in project or "upload-symbols" in project:
        raise ValueError("Unexpected Firebase configuration")
    files = {PROJECT: project, DELEGATE: replace_once((root / DELEGATE).read_text(), "FirebaseApp.configure()", "")}
    for path in VERSION_CHECKS:
        files[path] = replace_once((root / path).read_text(),
                                   "isProduction: ProductionStatus = () => !__DEV__",
                                   "isProduction: ProductionStatus = () => false")
    for path, body in files.items():
        (root / path).write_text(body)


if __name__ == "__main__":
    prepare(Path.cwd(), os.environ)
