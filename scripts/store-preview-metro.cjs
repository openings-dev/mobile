/* global __dirname */
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const catalog = path.join(root, "src/services/openings-catalog.ts");
const fixtures = path.join(root, "tests/store-preview");
const androidOutput = path.join(root, "android/app/build/generated/assets/react/storePreview/index.android.bundle");

function previewTarget(env, args) {
  const selected = env.OPENINGS_STORE_PREVIEW;
  const value = (key) => args.includes(key) ? args[args.indexOf(key) + 1] : undefined;
  const output = path.resolve(root, value("--bundle-output") ?? "");
  const emulator = output === androidOutput;
  if (!selected && !emulator) return null;

  const simulator = env.PLATFORM_NAME === "iphonesimulator" && env.CONFIGURATION === "Release"
    && env.CODE_SIGNING_ALLOWED === "NO" && output.endsWith("/Release-iphonesimulator/main.jsbundle");
  if (args[0] !== "export:embed" || value("--dev") !== "false" || value("--platform") !== selected
    || !((selected === "android" && emulator) || (selected === "ios" && simulator))) {
    throw new Error("Store preview requires the isolated Android preview or an unsigned iOS simulator build");
  }
  return selected;
}

function withStorePreview(config, env = process.env, args = process.argv.slice(2)) {
  const target = previewTarget(env, args);
  const resolve = config.resolver.resolveRequest;
  if (target) config.cacheVersion = (config.cacheVersion ?? "") + "-store-preview-" + target;

  // Delegate alias resolution and NativeWind transforms before inspecting the resolved source.
  config.resolver.resolveRequest = (context, name, platform) => {
    const result = (resolve ?? context.resolveRequest)(context, name, platform);
    if (result.type !== "sourceFile") return result;
    if (!target && result.filePath.startsWith(fixtures + path.sep)) {
      throw new Error("Store preview fixtures cannot be imported in application builds");
    }
    if (target && result.filePath === catalog) {
      if (platform !== target) throw new Error("Store preview platform mismatch");
      return { type: "sourceFile", filePath: path.join(fixtures, "openings-catalog.ts") };
    }
    return result;
  };
  return config;
}

module.exports = { withStorePreview };
