# 📦 NpmRunner
<div align="center">
  <!-- CI/CD workflow badge 🏖️ -->
  <a href="https://github.com/tutyamxx/NpmRunner/actions/workflows/ci.yml">
    <img src="https://github.com/tutyamxx/NpmRunner/actions/workflows/ci.yml/badge.svg" alt="CI/CD">
  </a>
  <br />

  <!-- Stylelint, ESLint, and Tests job badges 🏖️ -->
  <img src="https://img.shields.io/github/actions/workflow/status/tutyamxx/NpmRunner/ci.yml?job=stylelint&label=Stylelint&color=brightgreen" alt="Stylelint">
  <img src="https://img.shields.io/github/actions/workflow/status/tutyamxx/NpmRunner/ci.yml?job=eslint&label=ESLint&color=brightgreen" alt="ESLint">
  <img src="https://img.shields.io/github/actions/workflow/status/tutyamxx/NpmRunner/ci.yml?job=tests&label=Tests&color=brightgreen" alt="Tests">
</div>

<br />
<p align="center">
  <a href="https://reactjs.org/">
    <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  </a><a href="https://vitejs.dev/">
    <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  </a><a href="https://jestjs.io/">
    <img src="https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest" />
  </a><a href="https://vercel.com/">
    <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
  </a><a href="https://eslint.org/">
    <img src="https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white" alt="ESLint" />
  </a>
</p>

<div align="center">
  <img src="banner.png" alt="NpmRunner Banner" width="600" style="max-width: 100%; height: auto;" />
</div>

- **NpmRunner** is a **browser-based** `JavaScript`/`TypeScript` 🏖️ `sandbox` that lets you **explore and run npm packages directly in the browser**.
- **NOT** affiliated with `npm, Inc`.
- **NOT** a `RunKit` replacement but you can run stuff here exactly like on there

## 🏖️ What You Can Do / Features

- 🏖️ Load any npm package by `URL`
- 🏖️ Scoped packages are supported [Read Limitations](#️-limitations)
- 🏖️ Automatically fetch and render its `README` with sanitized `HTML`, `KaTeX` math formulas (`$...$` / `$$...$$`) and `Emoji` support
- 🏖️ Package info strip: latest version, weekly downloads, license, last published date and unpacked size
- 🏖️ Auto-import sample code from `README` into the `IDE`, if present
- 🏖️ Dynamic `ESM` loading, with `CommonJS (require)` support
- 🏖️ Run `JavaScript` or `TypeScript` safely inside a `sandboxed` iframe
- 🏖️ Smart language detection: the `IDE` switches to `JavaScript` or `TypeScript` automatically based on the `README` sample code
- 🏖️ Monaco Editor (`VS Code–like experience`) in browser
- 🏖️ `IntelliSense` autocomplete with automatic type acquisition for imported / required packages
- 🏖️ See console output and errors in real time
- 🏖️ Console glow feedback on success / error
- 🏖️ Clear editor &amp; clear console buttons
- 🏖️ Toggle between `Dark` / `Light` themes
- 🏖️ Shareable `URLs` per package, with a one-click share button
- 🏖️ Test packages without installing anything locally
- 🏖️ Works with almost all packages (`WIP here`, trying to make almost all of them load)

## ⚠️ Limitations

- Scoped packages are supported, but browser-incompatible packages cannot be loaded, usually those that expect a Node runtime.
- Native Node APIs (`fs`, `path`, `process`) are unavailable
- Some packages expect a Node runtime
- Not all `README` include runnable browser examples

## 🚀 Live Usage

Example usage:

- [https://npmrunner.com/sandbox/ml-distance](https://npmrunner.com/sandbox/ml-distance)
- [https://npmrunner.com/sandbox/@slidoapp/qrcode](https://npmrunner.com/sandbox/%40slidoapp%2Fqrcode)
- [https://npmrunner.com/sandbox/anser](https://npmrunner.com/sandbox/anser)
- [https://npmrunner.com/sandbox/orc-me](https://npmrunner.com/sandbox/orc-me)
- [https://npmrunner.com/sandbox/contains-emoji](https://npmrunner.com/sandbox/contains-emoji)
- [https://npmrunner.com/sandbox/is-valid-domain-extension](https://npmrunner.com/sandbox/is-valid-domain-extension)
- [https://npmrunner.com/sandbox/long](https://npmrunner.com/sandbox/long)
- [https://npmrunner.com/sandbox/mathml-tag-names](https://npmrunner.com/sandbox/mathml-tag-names)
- [https://npmrunner.com/sandbox/data-with-position](https://npmrunner.com/sandbox/data-with-position)
- [https://npmrunner.com/sandbox/skin-tone](https://npmrunner.com/sandbox/skin-tone)
- [https://npmrunner.com/sandbox/valibot](https://npmrunner.com/sandbox/valibot)

Type the package name in the search box or replace the `package name` in the URL as below.

```bash
https://npmrunner.com/sandbox/<package name>
```

## 📄 License

[PolyForm Noncommercial 1.0.0](LICENSE). Free for personal, hobby, research and educational use. Commercial use is not permitted without a separate license from the author.
