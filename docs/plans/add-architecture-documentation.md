I now have a thorough understanding of the entire repository. Let me write the implementation plan.

## Problem

New contributors have no map of the Qwitter repository. There is no document explaining the top-level directory layout, the application entry points, how UI components are organised, or how data flows from Firebase Firestore to the Vue components. Every onboarding question is answered by hand.

## Approach

Create `docs/architecture.md` as a plain Markdown file. It must reference only real paths found in the checkout and cover: top-level layout, the Quasar/Vue entry points, routing, the layout/page component hierarchy, the Firebase data layer, styling, and the platform-specific sub-projects (`src-electron`, `src-cordova`).

No existing source file is modified; a new `docs/` directory and `docs/architecture.md` file are created.

## Steps

1. **Create `docs/architecture.md`** with the following content sections (all paths verified in the checkout):

   - **Overview** — Qwitter is a Twitter-clone SPA built with Quasar Framework v1, Vue 2, and Firebase (Firestore). It can also run as an Electron desktop app or a Cordova mobile app.

   - **Top-level layout table** — list every root entry and its purpose:
     | Path | Purpose |
     |---|---|
     | `quasar.conf.js` | Quasar CLI config: boot files, CSS, extras, build mode, dev server, platform targets |
     | `babel.config.js` | Babel transpilation config |
     | `.postcssrc.js` | PostCSS config used by the build pipeline |
     | `jsconfig.json` | Editor path aliases (e.g. `src/` → `@/`) |
     | `package.json` | Dependencies: `quasar`, `@quasar/extras`, `firebase`, `date-fns`, `core-js` |
     | `public/` | Static assets served as-is (favicon, PWA icons) |
     | `src/` | Main application source |
     | `src-electron/` | Electron main-process wrapper |
     | `src-cordova/` | Cordova mobile wrapper (`config.xml`, platform packages) |

   - **Application entry points** — explain that Quasar's CLI assembles a virtual `main.js`; the developer-owned entry points are:
     - `src/App.vue` — root Vue component; contains only `<router-view />`.
     - `src/boot/firebase.js` — Quasar boot file; initialises Firebase, creates the Firestore `db` instance, and exports it for use anywhere in the app. Registered in `quasar.conf.js` under `boot: ['firebase']`.
     - `src-electron/main-process/electron-main.js` — Electron main-process entry for desktop builds.

   - **Routing** — `src/router/index.js` creates the `VueRouter` instance (hash mode, configured via `quasar.conf.js`). `src/router/routes.js` declares the route tree:
     - `/` → `layouts/MainLayout.vue` (shell) with two nested child routes:
       - `''` (index) → `pages/PageHome.vue` (name: `Home`)
       - `/about` → `pages/PageAbout.vue` (name: `About`)
     - `*` (catch-all) → `pages/Error404.vue`

   - **UI component hierarchy** — describe the three-layer structure:
     1. **Layout** (`src/layouts/MainLayout.vue`) — `<q-layout>` shell with a top `<q-header>` toolbar, a left `<q-drawer>` navigation sidebar (Home / About links), a right `<q-drawer>` trending/search sidebar, and a `<q-page-container>` where child pages render via `<router-view>` (wrapped in `<keep-alive>`).
     2. **Pages** (`src/pages/`) — full-page components mounted by the router:
        - `PageHome.vue` — compose-and-feed view; owns `qweets` array in local `data()`.
        - `PageAbout.vue` — static informational page.
        - `Error404.vue` — catch-all not-found page.
     3. No shared sub-components directory exists yet; all component logic lives inside the page files.

   - **Data flow** — step-by-step from Firestore to the DOM:
     1. `src/boot/firebase.js` calls `firebase.initializeApp()` and exports a `db` (Firestore) reference.
     2. `PageHome.vue` imports `db` and in the `mounted()` hook subscribes to `db.collection('qweets').orderBy('date').onSnapshot(...)`.
     3. The real-time snapshot listener handles three change types — `added` (prepends to `this.qweets`), `modified` (in-place update via `Object.assign`), `removed` (spliced out).
     4. `addNewQweet()` method calls `db.collection('qweets').add(newQweet)`.
     5. `deleteQweet(qweet)` calls `db.collection('qweets').doc(qweet.id).delete()`.
     6. `toggleLiked(qweet)` calls `db.collection('qweets').doc(qweet.id).update({ liked: ... })`.
     7. Dates are rendered with the `relativeDate` filter, which wraps `date-fns` `formatDistance`.
     8. There is no Vuex store; all state lives in `PageHome.vue`'s local `data()`.

   - **Styling** — `src/css/app.sass` is the global stylesheet (currently empty placeholder). Per-component scoped SASS blocks exist in `MainLayout.vue` (`.header-icon`) and `PageHome.vue` (`.new-qweet`, `.divider`, `.qweet`, `.qweet-content`, `.qweet-icons`). Quasar design tokens live in `src/css/quasar.variables.sass`. Icon sets loaded: Material Icons + FontAwesome v5 (configured in `quasar.conf.js` `extras`).

   - **Platform targets** — brief note that the same `src/` code runs on three platforms; `quasar dev` / `quasar build` target the web SPA; `-m electron` uses `src-electron/main-process/electron-main.js`; `-m cordova -T ios|android` uses `src-cordova/config.xml`.

## Done when

`docs/architecture.md` exists in the repository, references only real paths found in the checkout (`src/App.vue`, `src/boot/firebase.js`, `src/router/index.js`, `src/router/routes.js`, `src/layouts/MainLayout.vue`, `src/pages/PageHome.vue`, `src/pages/PageAbout.vue`, `src/pages/Error404.vue`, `src/css/app.sass`, `src/css/quasar.variables.sass`, `src-electron/main-process/electron-main.js`, `src-cordova/config.xml`, `quasar.conf.js`, `package.json`), and covers the layout, entry points, routing, component hierarchy, data flow, and styling conventions.

## Out of scope

- Modifying any existing source file.
- Adding a Vuex store, shared components directory, or any other feature.
- Documenting test infrastructure (none exists; `package.json` has no test runner).
- PWA or SSR configuration details beyond a passing mention.
