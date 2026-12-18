import { defineConfig } from "eslint/config";
import expoConfig from "eslint-config-expo/flat.js";

export default defineConfig([
  expoConfig,
  {
    ignores: [
      ".bundle/**",
      ".expo/**",
      ".github/modernize/.runtime/**",
      "android/**",
      "coverage/**",
      "dist/**",
      "ios/**",
      "vendor/bundle/**",
    ],
  },
]);
