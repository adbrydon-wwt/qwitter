# Qwitter — Architecture Overview

This document gives new contributors a map of the repository: where things live, how the application starts up, how pages are routed, and how data travels from Firebase Firestore to the UI.

---

## Overview

Qwitter is a Twitter-clone single-page application built with:

- **[Quasar Framework v1](https://quasar.dev/)** — Vue 2-based component library and CLI build tool.
- **Vue 2** — reactivity, components, routing, and filters.
- **Firebase (Firestore)** — real-time NoSQL cloud database; no custom backend server.
- **date-fns** — date formatting utilities.

The same `src/` source tree can be compiled for three targets:

| Target | Command | Notes |
|---|---|---|
| Web SPA | `quasar dev` / `quasar build` | Default; outputs to `dist/spa/` |
| Electron desktop | `quasar dev -m electron` | Uses `src-electron/` main-process wrapper |
| Cordova mobile (iOS / Android) | `quasar dev -m cordova -T ios\|android` | Uses `src-cordova/` wrapper |

---

## Top-level layout

```
qwitter/
├── quasar.conf.js          # Quasar CLI config: boot files, CSS, extras, build mode, dev server, platform targets
├── babel.config.js         # Babel transpilation config
├── .postcssrc.js           # PostCSS config used by the build pipeline
├── jsconfig.json           # Editor path aliases (e.g. src/ → @/)
├── package.json            # Dependencies: quasar, @quasar/extras, firebase, date-fns, core-js
├── public/                 # Static assets served as-is (favicon, PWA icons)
├── src/                    # Main application source (see below)
├── src-electron/           # Electron main-process wrapper
└── src-cordova/            # Cordova mobile wrapper (config.xml, platform packages)
```

---

## Application entry points

Quasar's CLI assembles a virtual `main.js` at build time; developers do not write or edit it directly. The developer-owned entry points are:

### `src/App.vue`

The root Vue component. Its template contains only a single `<router-view />`, which Quasar replaces with the matched route's component tree.

### `src/boot/firebase.js`

A [Quasar boot file](https://quasar.dev/quasar-cli/boot-files) that runs once before the app mounts. It:

1. Calls `firebase.initializeApp(firebaseConfig)` to connect to the Firebase project.
2. Creates a Firestore instance: `let db = firebase.firestore()`.
3. Exports `db` as the default export so any module can `import db from 'src/boot/firebase'`.

It is registered in `quasar.conf.js` under `boot: ['firebase']`, which tells the CLI to execute it during startup.

> **Note:** `firebaseConfig` contains placeholder values in the repository. Each developer must supply their own Firebase project credentials before the app will connect to Firestore.

### `src-electron/main-process/electron-main.js`

The Electron main-process entry point for desktop builds. It is only used when building with `-m electron` and is not involved in the web SPA or Cordova targets.

---

## Routing

| File | Role |
|---|---|
| `src/router/index.js` | Creates the `VueRouter` instance. The router mode (`hash` or `history`) is set via `quasar.conf.js` → `build.vueRouterMode`. |
| `src/router/routes.js` | Declares the full route tree (see below). |

### Route tree (`src/router/routes.js`)

```
/                           → layouts/MainLayout.vue  (shell — always rendered)
├── '' (index)              → pages/PageHome.vue       (name: 'Home')
└── /about                  → pages/PageAbout.vue      (name: 'About')
*  (catch-all)              → pages/Error404.vue
```

- The `/` route uses **nested children**, so `MainLayout.vue` stays mounted while only the inner page swaps.
- The `*` catch-all is always listed last and renders the 404 page for any unmatched path.

---

## UI component hierarchy

Components are organised in three layers:

### 1. Layout — `src/layouts/MainLayout.vue`

The persistent shell that wraps every page. Rendered by the `/` route and never unmounted while navigating between child pages. Contains:

- `<q-header>` — top toolbar with the Qwitter brand.
- Left `<q-drawer>` — navigation sidebar with **Home** and **About** links (`<q-route-tab>` / router links).
- Right `<q-drawer>` — trending / search sidebar (UI placeholder; no live data).
- `<q-page-container>` with a `<keep-alive><router-view /></keep-alive>` — where child pages mount. `keep-alive` preserves component state when switching between pages.

### 2. Pages — `src/pages/`

Full-page components mounted by the router inside `MainLayout.vue`:

| File | Route | Description |
|---|---|---|
| `src/pages/PageHome.vue` | `/` | Compose-and-feed view. Owns the `qweets` array in local `data()`, subscribes to Firestore, and handles all CRUD operations. |
| `src/pages/PageAbout.vue` | `/about` | Static informational page. No dynamic data. |
| `src/pages/Error404.vue` | `*` | Catch-all not-found page. |

### 3. Shared components

No shared sub-components directory exists yet. All component logic lives inside the page files themselves.

---

## Data flow

All application state lives in `PageHome.vue`'s local `data()`. There is **no Vuex store**.

```
Firebase Firestore
        │
        │  onSnapshot (real-time listener)
        ▼
src/boot/firebase.js  ──exports──▶  db (Firestore reference)
        │
        │  import db from 'src/boot/firebase'
        ▼
src/pages/PageHome.vue
  ├─ mounted()  →  db.collection('qweets').orderBy('date').onSnapshot(...)
  │                  ├─ change.type === 'added'    → this.qweets.unshift(qweetChange)
  │                  ├─ change.type === 'modified' → Object.assign(this.qweets[index], qweetChange)
  │                  └─ change.type === 'removed'  → this.qweets.splice(index, 1)
  │
  ├─ addNewQweet()    → db.collection('qweets').add(newQweet)
  ├─ deleteQweet()    → db.collection('qweets').doc(qweet.id).delete()
  └─ toggleLiked()    → db.collection('qweets').doc(qweet.id).update({ liked: ... })
```

Step by step:

1. **Boot** — `src/boot/firebase.js` initialises Firebase and exports `db`.
2. **Subscribe** — `PageHome.vue`'s `mounted()` hook calls `db.collection('qweets').orderBy('date').onSnapshot(...)`. Firestore pushes updates in real time; no polling is needed.
3. **Render** — the `qweets` array in `data()` is reactive; Vue re-renders the list whenever it changes.
4. **Write** — `addNewQweet()`, `deleteQweet()`, and `toggleLiked()` call Firestore write methods directly. The `onSnapshot` listener automatically picks up any resulting changes and updates the local array.
5. **Date display** — the `relativeDate` Vue filter (defined in `PageHome.vue`) wraps `date-fns`'s `formatDistance` to show human-readable relative times (e.g. "5 minutes ago").

---

## Styling

| Path | Purpose |
|---|---|
| `src/css/app.sass` | Global stylesheet. Currently an empty placeholder; add app-wide rules here. |
| `src/css/quasar.variables.sass` | Quasar design tokens (primary colour, etc.). Override Quasar defaults here. |

Per-component scoped `<style lang="sass">` blocks:

- **`src/layouts/MainLayout.vue`** — `.header-icon`
- **`src/pages/PageHome.vue`** — `.new-qweet`, `.divider`, `.qweet`, `.qweet-content`, `.qweet-icons`

Icon sets are loaded via `quasar.conf.js` `extras`:

- **Material Icons** — used for standard UI icons.
- **FontAwesome v5 (Free)** — used for tweet-action icons (`far fa-comment`, `fas fa-retweet`, `fas fa-heart`, `fas fa-trash`).

---

## Platform targets

The same `src/` code is shared across all three build targets:

| Target | Entry / config | Notes |
|---|---|---|
| **Web SPA** | `quasar.conf.js` | `quasar dev` for development, `quasar build` for production. Output: `dist/spa/`. |
| **Electron** | `src-electron/main-process/electron-main.js` | `quasar dev -m electron` / `quasar build -m electron`. Wraps the SPA in a native desktop window. |
| **Cordova** | `src-cordova/config.xml` | `quasar dev -m cordova -T ios` or `-T android`. Wraps the SPA in a native mobile WebView. |
