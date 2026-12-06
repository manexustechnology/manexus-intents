// Lint rules for manexus-intents. Source (src, shared, server, functions) gets the type-aware strict set;
// tests, scripts and config files get the syntax-only rules, because no tsconfig covers them.
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const SIZE = { skipBlankLines: true, skipComments: true };

export default tseslint.config(
  { ignores: ["dist/", ".wrangler/", "playwright-report/", "test-results/"] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  comments.recommended,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      // A disable comment names its rule and says why.
      "@eslint-community/eslint-comments/no-unlimited-disable": "error",
      "@eslint-community/eslint-comments/require-description": "error",
      // A switch over a union lists every member and has no default, so a new member is a compile error.
      "@typescript-eslint/switch-exhaustiveness-check": ["error", { allowDefaultCaseForExhaustiveSwitch: false, considerDefaultExhaustiveForUnions: false }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Input validation here rejects control characters on purpose, which is what this rule forbids writing.
      "no-control-regex": "off",

      // Not met yet. Warnings, with the total pinned by `npm run lint` (--max-warnings): the count may only go down.
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/strict-boolean-expressions": "warn",
      "@typescript-eslint/restrict-template-expressions": "warn",
      "@typescript-eslint/no-confusing-void-expression": "warn",
      "@typescript-eslint/no-unnecessary-condition": "warn",
      "@typescript-eslint/no-unnecessary-type-parameters": "warn",
      "@typescript-eslint/no-misused-promises": "warn",
      "@typescript-eslint/no-unnecessary-type-conversion": "warn",
      "@typescript-eslint/only-throw-error": "warn",
      "@typescript-eslint/no-unsafe-member-access": "warn",
      complexity: ["warn", 10],
      "max-depth": ["warn", 3],
      "max-params": ["warn", 3],
      "max-lines-per-function": ["warn", { max: 60, ...SIZE }],
      "max-lines": ["warn", { max: 300, ...SIZE }],
    },
  },
  {
    files: ["tests/**", "scripts/**", "*.config.ts", "*.config.js"],
    extends: [tseslint.configs.disableTypeChecked],
    rules: { "@typescript-eslint/strict-boolean-expressions": "off", "@typescript-eslint/switch-exhaustiveness-check": "off" },
  },
  {
    // Tests: no size limits, and `!` and `any` are allowed on fixtures and fakes.
    files: ["tests/**"],
    rules: {
      complexity: "off", "max-depth": "off", "max-params": "off", "max-lines-per-function": "off", "max-lines": "off",
      "@typescript-eslint/no-non-null-assertion": "off", "@typescript-eslint/no-explicit-any": "off",
    },
  },
);
