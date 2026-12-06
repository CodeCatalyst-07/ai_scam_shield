import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettierConfig from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "react", "react/*", "react-dom", "react-dom/*"],
              message: "src/core must remain framework-free (no next or react imports).",
            },
            {
              group: ["@/providers", "@/providers/*", "../providers*", "../../providers*"],
              message: "src/core must not import from src/providers.",
            },
            {
              group: ["@/app", "@/app/*", "../app*", "../../app*"],
              message: "src/core must not import from src/app.",
            },
            {
              group: ["@/components", "@/components/*", "../components*", "../../components*"],
              message: "src/core must not import from src/components.",
            },
            {
              group: ["@/config", "@/config/*", "../config*", "../../config*"],
              message: "src/core must not import from src/config.",
            },
          ],
        },
      ],
      "no-console": "error",
    },
  },
  {
    files: ["src/providers/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "react", "react/*", "react-dom", "react-dom/*"],
              message: "src/providers must not depend on next or react.",
            },
            {
              group: ["@/services", "@/services/*", "../services*", "../../services*"],
              message: "src/providers must not import from src/services.",
            },
            {
              group: ["@/app", "@/app/*", "../app*", "../../app*"],
              message: "src/providers must not import from src/app.",
            },
            {
              group: ["@/components", "@/components/*", "../components*", "../../components*"],
              message: "src/providers must not import from src/components.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/services/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "react", "react/*", "react-dom", "react-dom/*"],
              message: "src/services must not depend on next or react.",
            },
            {
              group: ["@/app", "@/app/*", "../app*", "../../app*"],
              message: "src/services must not import from src/app.",
            },
            {
              group: ["@/components", "@/components/*", "../components*", "../../components*"],
              message: "src/services must not import from src/components.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/contracts/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "react", "react/*", "react-dom", "react-dom/*"],
              message: "src/contracts must remain pure (no next or react imports).",
            },
            {
              group: [
                "@/services",
                "@/services/*",
                "@/providers",
                "@/providers/*",
                "@/app",
                "@/app/*",
                "@/components",
                "@/components/*",
                "@/config",
                "@/config/*",
              ],
              message: "src/contracts may only import zod and src/core types.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/config/env", "../config/env", "../../config/env"],
              message: "UI components and client libs must never import server-side env config.",
            },
            {
              group: ["@/services", "@/services/*", "../services*", "../../services*"],
              message: "UI components and client libs must not import src/services.",
            },
            {
              group: ["@/providers", "@/providers/*", "../providers*", "../../providers*"],
              message: "UI components and client libs must not import src/providers.",
            },
          ],
        },
      ],
    },
  },
  {
    rules: {
      "no-console": "error",
    },
  },
  prettierConfig,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
