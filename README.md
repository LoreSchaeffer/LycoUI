<div align="center">
  <h1>Lyco UI</h1>
  <p>A high-density, low-noise, dual-target UI component library for React and Vanilla HTML/CSS/JS.</p>

  [![Version](https://img.shields.io/badge/version-1.4.0-blue.svg?style=for-the-badge&color=007AFF)](https://github.com/LoreSchaeffer/LycoUI)
  [![License](https://img.shields.io/badge/license-MIT-green.svg?style=for-the-badge)](https://github.com/LoreSchaeffer/LycoUI/blob/main/LICENSE)
  [![React](https://img.shields.io/badge/React-19.0+-61DAFB.svg?style=for-the-badge&logo=react)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6.svg?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
</div>

<hr />

## ✨ Features

- **Dual-Target Architecture**: Use as typed React components or drop into Vanilla HTML with a single CSS/JS bundle (`data-*` auto-init, scoped root mounting, and idempotent teardown).
- **Premium Aesthetics**: Built with the "Linear-style" design language. Deep dark mode, subtle borders, and smooth micro-interactions.
- **Responsive Layout & Utilities**: Breakpoint-prefixed display, flex, sizing, spacing, and positioning utilities (`sm:`–`xxl:`), plus exported `breakpoints` tokens and `.grid-container`.
- **Zero Configuration**: Works out of the box with Vite, Next.js, or plain HTML.
- **Accessibility & Motion First**: Semantic roles, native form controls, visible focus, keyboard navigation, `prefers-reduced-motion` support, and coarse-pointer ergonomics across supported components.
- **Perceptually Uniform Colors**: LCH/OKLCH color system ensures WCAG AA contrast and luminous accents across all neutral dark themes.

## 📖 Documentation

Full documentation and interactive examples are available at:  
[**https://ui.lycoris.it/**](https://ui.lycoris.it/)

## 🚀 Installation

### 1. Configure Registry

Create or edit the `.npmrc` file in your project root to point to the GitHub Packages registry:

```ini
@loreschaeffer:registry=https://npm.pkg.github.com
```

### 2. Authenticate

Log in using your GitHub Personal Access Token (PAT) with `read:packages` permissions:

```bash
npm login --registry=https://npm.pkg.github.com
```

### 3. Install

Install the package via npm, yarn, or pnpm:

```bash
npm install @loreschaeffer/lyco-ui
```

## 💻 Usage

### React Integration

Import the stylesheet once in your entry point, then use the components natively:

```tsx
// main.tsx
import '@loreschaeffer/lyco-ui/style.css';
import { Button } from '@loreschaeffer/lyco-ui';

export const App = () => (
  <Button variant="primary">Click Me</Button>
);
```

### Vanilla HTML/CSS/JS

No build steps required. Simply include the CSS and JS bundles, and use the provided classes:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lyco UI App</title>
  <!-- 1. Import Styles -->
  <link rel="stylesheet" href="node_modules/@loreschaeffer/lyco-ui/dist/lyco-ui.css">
</head>
<body>
  <!-- 2. Write HTML -->
  <button class="btn btn-primary">Click Me</button>

  <!-- 3. Import Vanilla JS Controller (Auto-initializes interactive components) -->
  <script type="module" src="node_modules/@loreschaeffer/lyco-ui/dist/vanilla.es.js"></script>
</body>
</html>
```

## 📦 Peer Dependencies

| Package | Required | Notes |
|---------|----------|-------|
| `react` | Yes (for React target) | `^19.0.0` |
| `react-dom` | Yes (for React target) | `^19.0.0` |
| `shiki` | Optional | Enables additional bundled syntax languages for `<Code />` in module-bundled applications |

## 🤝 Contributing

We welcome contributions! Please check our rules and architecture guidelines before submitting a PR.

### Package and browser checks

```bash
npm ci
npm run test:unit
npm run test:package
npx playwright install chromium firefox webkit
npm run test:parity
```

The package check installs the built tarball into a clean consumer and verifies both entry points with Node.js `import` and `require`. The browser suite exercises the compiled React and Vanilla artifacts and the published HTML examples. Set `LYCO_TEST_DOCS=1` to include the actual documentation development server. Use `npm run dev:docs` to build the core package and open the docs locally.

### Browser compatibility

The core JavaScript and CSS syntax targets are pinned to Chrome 111, Edge 111, Firefox 114, Safari 16.4 and iOS 16.4. These are compiler targets. The runtime verification matrix below records a separate level of evidence. [Vite build targets](https://vite.dev/config/build-options#build-target)

| Coverage | Environment | Verification |
| --- | --- | --- |
| Chromium, Firefox and WebKit | Linux in CI, Windows locally | Desktop component and package suite |
| Google Chrome and Microsoft Edge | Windows 2025 in CI, installed browser channels locally | Compiled package compatibility checks |
| Android viewport and touch | Chromium with the Playwright Pixel 7 profile | Emulated touch and capability fallbacks |
| iOS viewport and touch | WebKit with the Playwright iPhone 13 profile | Emulated touch and capability fallbacks, with macOS configured in CI |
| Native Safari, physical mobile devices and older browser releases | Separate real-device or version-specific environments | Pending verification |

Local compatibility run (2026-12-17, Windows 11 build 26200) verified 210 unit tests, the packaged ESM/CJS/SSR/CSS consumer check, and 418 Playwright checks across Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2, Chrome 159.0.8154.59, and Edge 159.0.4402.55 (including the emulated Pixel 7 and iPhone 13 profiles and docs previews).

The compatibility cases remove `showModal`, `ResizeObserver` and `inert`, exercise the date picker without a native date control, and check the built stylesheet without `color-mix()`. Playwright WebKit and mobile profiles exercise the engine and emulation. [Playwright browsers and emulation](https://playwright.dev/docs/browsers)

With the local Chrome and Edge channels installed, set `LYCO_TEST_BROWSER_CHANNELS=1` and run `npm run test:parity -- tests/parity/compatibility.spec.ts` to add them to the compatibility matrix.

## 📄 License

This project is licensed under the [MIT License](LICENSE).
