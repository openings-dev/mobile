const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const { withStorePreview } = require("./scripts/store-preview-metro.cjs");

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

const styled = withNativeWind(config, {
  input: "./global.css",
  inlineRem: 16,
});

module.exports = withStorePreview(styled);
