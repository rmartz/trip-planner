import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import storybook from "eslint-plugin-storybook";

import { localPlugin } from "./eslint-rules/index.ts";

// Allowed dependency direction for the layering policy below (a layer may import
// the listed lower layers). Keeps the seven near-identical policies readable.
const canImport = (...types) => ({
  to: { element: { types: { anyOf: types } } },
});

// `no-restricted-syntax` selectors that statically enforce AGENTS.md
// conventions. ESLint does not merge this rule's array across config objects
// (the last matching config wins), so the stories and `*.test.*` blocks below
// re-include these alongside their own selectors.
// `allowImportingTsExtensions` (tsconfig.json) exists only so eslint-rules/,
// which Node runs directly, can import `./rule.ts`. App code keeps
// extensionless specifiers. Like `no-restricted-syntax`, this rule's options do
// not merge across config objects, so the stories block re-includes it.
const tsExtensionImportPattern = {
  regex: "\\.(c|m)?tsx?$",
  message: "Import app modules without a `.ts`/`.tsx` extension.",
};

// UI text uses the one sans font (#788): the `type-*` roles in globals.css,
// never `font-mono`. `fontMonoExempt` files are allowed it: raw member IDs,
// plus files that in-flight PRs edit, which #791's sweep converts.
const noFontMono = [
  {
    selector: "Literal[value=/\\bfont-mono\\b/]",
    message:
      "UI text uses the sans type roles (`type-meta`, `type-pill` …), not `font-mono`.",
  },
  {
    selector: "TemplateElement[value.raw=/\\bfont-mono\\b/]",
    message:
      "UI text uses the sans type roles (`type-meta`, `type-pill` …), not `font-mono`.",
  },
];
const fontMonoExempt = [
  "src/features/trips/RemoveLegConfirmModalView.tsx",
  // Remove these in #791 once their in-flight PRs have merged.
  "src/app/trips/[[]tripId]/activities/ActivitiesTripPageView.tsx",
  "src/features/lodging/LodgingGuestOverviewView.tsx",
  "src/features/lodging/LodgingPlannerOverviewView.tsx",
  "src/features/transport/TransportPlannerOverviewView.tsx",
];

const noRestrictedSyntax = [
  {
    // Inline `import("…").Type` grabbing a named type — use a module-level
    // `import type { … }`. Qualifier-only, so bare `typeof import("…")`
    // (module-type queries, e.g. vi.importActual) stay allowed.
    selector: "TSImportType[qualifier]",
    message:
      'No function-style imports: use a module-level `import type { … } from "…"` instead of inline `import("…").Type`.',
  },
  {
    selector: "CallExpression[callee.type='ArrowFunctionExpression']",
    message:
      "No IIFEs: extract a named helper or compute the value with a plain expression.",
  },
  {
    selector: "CallExpression[callee.type='FunctionExpression']",
    message:
      "No IIFEs: extract a named helper or compute the value with a plain expression.",
  },
  {
    selector: "CallExpression[callee.property.name='then']",
    message: "Use async/await, not a .then() chain.",
  },
  {
    selector: "CallExpression[callee.name='test']",
    message: "Use describe/it from Vitest, not test().",
  },
  {
    selector: "CallExpression[callee.object.name='test']",
    message: "Use describe/it from Vitest, not test.each/test.skip/etc.",
  },
  {
    selector: "CallExpression[callee.property.name='toBeInTheDocument']",
    message:
      "Do not use .toBeInTheDocument(); assert .toBeDefined() or check .textContent.",
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/.claude/**",
      "**/dist/**",
      "**/node_modules/**",
      "**/.next/**",
      "**/next-env.d.ts",
      ".storybook/**",
      "storybook-static/**",
      "vitest.config.mts",
      "src/components/ui/**",
    ],
  },
  js.configs.recommended,
  {
    files: [
      "eslint-rules/**/*.ts",
      "src/**/*.{ts,tsx}",
      "scripts/**/*.ts",
      "*.{ts,tsx}",
    ],
    extends: [
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        project: ["./tsconfig.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Statically enforce code-style conventions that AGENTS.md previously
      // stated only in prose. Every rule here is core ESLint or typescript-eslint
      // (already installed) — no new dependency.
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "separate-type-imports",
          // Allow bare `import()` type queries: the idiomatic
          // `vi.importActual<typeof import("mod")>()` mock pattern relies on
          // them, and they are not the inline-named-type anti-pattern below
          // (that is caught by the no-restricted-syntax rule).
          disallowTypeAnnotations: false,
        },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "no-restricted-syntax": ["error", ...noRestrictedSyntax, ...noFontMono],
    },
  },
  {
    files: fontMonoExempt,
    rules: {
      "no-restricted-syntax": ["error", ...noRestrictedSyntax],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.ts", "*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      // The recommended preset adds the React Compiler rules (purity, refs,
      // immutability, …) on top of the classic hooks rules.
      ...reactHooks.configs["recommended-latest"].rules,
      "react-hooks/exhaustive-deps": "error",
      // File-length hard cap (replaces the bespoke check-file-length.sh / File
      // Length CI job). Source files: 400. Test files get 600 via a later
      // last-match-wins override. Counts every line so the cap matches wc -l.
      "max-lines": [
        "error",
        { max: 400, skipBlankLines: false, skipComments: false },
      ],
      // Enforce alphabetical ordering of named members within each import statement.
      // ignoreDeclarationSort: true — import statement order is not enforced (grouping
      // by framework/internal/relative carries semantic value and is left to the author).
      // ignoreMemberSort: false — named specifiers must be alphabetical within a statement.
      // Aliased specifiers sort by their local binding name (e.g. `signOut as firebaseSignOut`
      // sorts under "f", not "s").
      "sort-imports": [
        "error",
        {
          ignoreCase: true,
          ignoreDeclarationSort: true,
          ignoreMemberSort: false,
          allowSeparatedGroups: false,
        },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [...tseslint.configs.recommended],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  // Architectural layering (eslint-plugin-boundaries). Enforce the dependency
  // direction between the current top-level src/ layers: lower layers stay
  // decoupled from UI and routes, so `lib`/`services` never import components or
  // pages and nothing imports route files under `app/`. Elements are the
  // type-siloed dirs today; as the codebase migrates to domain verticals (#454)
  // these element definitions move with it.
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { alwaysTryTypes: true, project: "./tsconfig.json" },
      },
      "boundaries/elements": [
        { type: "app", pattern: "src/app/**" },
        // Domain verticals (#454): each src/features/<domain> holds a feature's
        // components/hooks/(services)/types together behind a public index.ts.
        { type: "feature", pattern: "src/features/**" },
        { type: "components", pattern: "src/components/**" },
        { type: "hooks", pattern: "src/hooks/**" },
        { type: "services", pattern: "src/services/**" },
        { type: "server", pattern: "src/server/**" },
        { type: "store", pattern: "src/store/**" },
        { type: "lib", pattern: "src/lib/**" },
      ],
    },
    rules: {
      // Files outside the element map (src/proxy.ts, src/test-setup, root configs)
      // are intentionally unclassified — do not flag them.
      "boundaries/no-unknown": "off",
      "boundaries/no-unknown-files": "off",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { types: "app" } },
              allow: canImport(
                "app",
                "feature",
                "components",
                "hooks",
                "services",
                "server",
                "store",
                "lib",
              ),
            },
            {
              // A domain vertical may compose other verticals and reach the
              // shared lower layers; it must not import route files under app/.
              // (Lower layers still cannot import a feature — no inversion.)
              from: { element: { types: "feature" } },
              allow: canImport(
                "feature",
                "components",
                "hooks",
                "services",
                "server",
                "store",
                "lib",
              ),
            },
            {
              from: { element: { types: "components" } },
              allow: canImport(
                "components",
                "hooks",
                "services",
                "store",
                "lib",
              ),
            },
            {
              from: { element: { types: "hooks" } },
              allow: canImport("hooks", "services", "store", "lib"),
            },
            {
              from: { element: { types: "services" } },
              allow: canImport("services", "server", "lib"),
            },
            {
              from: { element: { types: "server" } },
              allow: canImport("server", "lib"),
            },
            {
              from: { element: { types: "store" } },
              allow: canImport("store", "services", "lib"),
            },
            {
              from: { element: { types: "lib" } },
              allow: canImport("lib"),
            },
          ],
        },
      ],
    },
  },
  // Root-level framework config files (Sentry, Next.js) use SDK types that don't
  // resolve cleanly under strictTypeChecked — relax unsafe-call/member rules
  {
    files: ["sentry.*.config.ts", "instrumentation.ts", "next.config.ts"],
    rules: {
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
    },
  },
  // Test files use Response.json() which inherently returns `any`; relax unsafe rules
  {
    files: ["src/**/*.spec.ts", "src/**/*.spec.tsx"],
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  // Storybook stories use loose patterns; skip strict type checking
  {
    files: ["src/**/*.stories.tsx"],
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
    },
  },
  // File-length hard cap for test files — 600 vs the 400 source cap. Placed
  // after the base rules block so last-match-wins raises the ceiling for specs
  // and files under a `-tests/` dir (mirrors the old check-file-length.sh tiers).
  {
    files: [
      "**/*.spec.{ts,tsx}",
      "**/*.test.{ts,tsx}",
      "**/*-tests/**/*.{ts,tsx}",
    ],
    rules: {
      "max-lines": [
        "error",
        { max: 600, skipBlankLines: false, skipComments: false },
      ],
    },
  },
  // This repository's own rules (eslint-rules/, registered as `local/*`). Each
  // one turns a piece of recurring review feedback into a lint error: see
  // "Preventing Recurrence" in AGENTS.md before adding prose for a pattern a
  // rule could catch instead.
  {
    files: ["eslint-rules/**/*.ts", "src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    plugins: { local: localPlugin },
    rules: {
      "local/alphabetical-members": "error",
      "local/component-props-interface": "error",
      "local/no-immediate-return": "error",
    },
  },
  {
    files: ["src/**/copy.ts", "src/**/*.copy.ts"],
    plugins: { local: localPlugin },
    rules: {
      "local/copy-file-exports": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [tsExtensionImportPattern] },
      ],
    },
  },
  // "Named exports, not default exports." Next.js special files, Redux slices
  // and the story `export default meta` (blocks below) are the exceptions.
  {
    files: ["eslint-rules/**/*.ts", "src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    rules: {
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            defaultFrom: true,
            direct: true,
            named: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  {
    // Next.js requires a default export from its special route and metadata
    // files, and a Redux slice file keeps its reducer as the default export.
    files: [
      "src/app/**/{default,error,forbidden,global-error,global-not-found,layout,loading,not-found,page,template,unauthorized}.{ts,tsx}",
      "src/app/**/{apple-icon,icon,manifest,opengraph-image,robots,sitemap,twitter-image}.{ts,tsx}",
      "src/**/*-slice.ts",
    ],
    rules: {
      "no-restricted-exports": "off",
    },
  },
  {
    // Stories render from mock fixtures alone: no Firebase, data services,
    // hooks, stores, query client or router (type imports are fine). Their only
    // default export is the required `export default meta`.
    files: ["src/**/*.stories.tsx"],
    rules: {
      "no-restricted-exports": "off",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            tsExtensionImportPattern,
            {
              regex:
                "^(firebase|firebase-admin|@tanstack/react-query|react-redux|next/navigation)(/.*)?$|^@/(services|hooks|store)(/.*)?$",
              allowTypeImports: true,
              message:
                "Stories use mock fixtures only: no Firebase, data services, hooks, stores, query client or router.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        ...noRestrictedSyntax,
        ...noFontMono,
        {
          selector: "ExportDefaultDeclaration > :not(Identifier[name='meta'])",
          message:
            "A story file's only default export is `export default meta`.",
        },
      ],
    },
  },
  {
    // "Use the `.spec.ts` / `.spec.tsx` extension (not `.test.ts`)."
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...noRestrictedSyntax,
        {
          selector: "Program",
          message: "Name test files `*.spec.ts(x)`, not `*.test.ts(x)`.",
        },
      ],
    },
  },
  ...storybook.configs["flat/recommended"],
);
