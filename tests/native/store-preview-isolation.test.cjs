/* global __dirname */
const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");
const { withStorePreview } = require("../../scripts/store-preview-metro.cjs");

const root = path.resolve(__dirname, "../..");
const catalog = path.join(root, "src/services/openings-catalog.ts");
const fixture = path.join(root, "tests/store-preview/openings-catalog.ts");
const apk = "android/app/build/generated/assets/react/storePreview/index.android.bundle";
const simulator = {
  OPENINGS_STORE_PREVIEW: "ios",
  PLATFORM_NAME: "iphonesimulator",
  CONFIGURATION: "Release",
  CODE_SIGNING_ALLOWED: "NO",
};
const android = { OPENINGS_STORE_PREVIEW: "android" };
const source = (filePath) => ({ type: "sourceFile", filePath });

function resolve(env, platform, output, command = "export:embed") {
  const args = [command, "--platform", platform, "--dev", "false", "--bundle-output", output];
  const config = withStorePreview({
    resolver: {
      resolveRequest(context, request) {
        if (request === "./global.css") return source("transformed.css");
        return context.resolveRequest(request);
      },
    },
  }, env, args);
  const context = { resolveRequest: (name) => source(name === "@/services/openings-catalog" ? catalog : name) };
  return (name) => config.resolver.resolveRequest(context, name, platform);
}

test("normal builds resolve the live service and block imports from the screenshot folder", () => {
  for (const target of ["release", "debug"]) {
    const load = resolve({}, "android", apk.replace("storePreview", target));
    assert.deepEqual(load("@/services/openings-catalog"), source(catalog));
    assert.throws(() => load(fixture), /preview/);
    assert.throws(() => load(path.join(root, "tests/store-preview/jobs.json")), /preview/);
    assert.deepEqual(load("./global.css"), source("transformed.css"));
  }
  assert.deepEqual(resolve({}, "ios", "main.jsbundle")(catalog), source(catalog));
});

test("only the selected emulator and unsigned simulator substitute fictional jobs", () => {
  for (const load of [
    resolve(android, "android", apk),
    resolve(android, "android", path.join(root, apk)),
    resolve(simulator, "ios", "/build/Release-iphonesimulator/main.jsbundle"),
  ]) {
    assert.deepEqual(load("@/services/openings-catalog"), source(fixture));
    assert.deepEqual(load(catalog), source(fixture));
    assert.deepEqual(load("./global.css"), source("transformed.css"));
  }
});

test("a missing selector on the emulator or a selector on any ordinary build fails closed", () => {
  assert.throws(() => resolve({}, "android", apk), /preview/);
  for (const target of ["release", "debug", "release/storePreview"]) {
    assert.throws(() => resolve(android, "android", apk.replace("storePreview", target)), /preview/);
  }
  assert.throws(() => resolve(android, "android", apk, "start"), /preview/);
  assert.throws(() => resolve(simulator, "android", apk), /preview/);
  for (const override of [
    { PLATFORM_NAME: "iphoneos" }, { CONFIGURATION: "Debug" }, { CODE_SIGNING_ALLOWED: "YES" },
  ]) {
    assert.throws(() => resolve({ ...simulator, ...override }, "ios", "/build/Release-iphonesimulator/main.jsbundle"), /preview/);
  }
});
