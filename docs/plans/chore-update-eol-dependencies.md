## Problem

All core dependencies are EOL or severely outdated: `quasar` v1 (Vue 2, unmaintained), `@quasar/app` v2, `@quasar/extras` v1, `firebase` v8 (namespace API, superseded), `electron` v9, `electron-packager` v14, `core-js` v3.6.5, `date-fns` v2.16.1, and engine floors of Node 10 / npm 6 / yarn 1. The Firebase v8 namespace API (`firebase.firestore()`, `db.collection().add()` etc.) is removed in Firebase v10. Quasar v1→v2 is a breaking upgrade (Vue 2→Vue 3, config file rename, component API changes). These two upgrades together touch every layer of the app.

---

## Approach

Upgrade dependencies in three self-contained layers, in order, so each layer can be verified before the next begins:

1. **Infrastructure** – `package.json` version pins and engine floors.
2. **Firebase boot + data layer** – rewrite `src/boot/firebase.js` and `src/pages/PageHome.vue` from the v8 namespace API to the v10 modular (tree-shakeable) API.
3. **Quasar/build config** – rename `quasar.conf.js` → `quasar.config.js` and update the options object to the Quasar v2 / `@quasar/app-webpack` v4 shape; fix the one Vue 3 breaking change in `PageHome.vue` (removal of `filters`).

No backend, no tests, no router logic, and no Cordova source files require changes — the router (`src/router/routes.js`) and all layout/page templates except `PageHome.vue` are forward-compatible as-is. The Electron main-process files (`src-electron/main-process/electron-main.js`, `electron-main.dev.js`) need no changes for the version bump itself, but `electron-devtools-installer` must stay at a version compatible with Electron 27.

---

## Steps

1. **`package.json` — update version ranges and engine floors**

   - `dependencies`:
     - `@quasar/extras`: `"^1.0.0"` → `"^2.0.0"` (Quasar v2 extras)
     - `core-js`: `"^3.6.5"` → `"^3.36.0"`
     - `date-fns`: `"^2.16.1"` → `"^2.30.0"`
     - `firebase`: `"^8.2.4"` → `"^10.7.0"`
     - `quasar`: `"^1.0.0"` → `"^2.14.0"`
   - `devDependencies`:
     - `@quasar/app`: remove this key entirely; add `"@quasar/app-webpack": "^4.0.0"` (the v2 CLI package was renamed)
     - `electron`: `"^9.4.1"` → `"^27.0.0"`
     - `electron-packager`: `"^14.2.1"` → `"^17.1.1"`
     - `electron-devtools-installer`: keep `"^3.2.0"` (compatible with Electron 27) or bump to `"^3.2.0"` if already there
   - `engines`:
     - `node`: `">= 10.18.1"` → `">= 18.0.0"`
     - `npm`: `">= 6.13.4"` → `">= 9.0.0"`
     - `yarn`: `">= 1.21.1"` → `">= 3.6.0"`

2. **`src/boot/firebase.js` — rewrite to Firebase v10 modular API**

   Replace the entire file:
   ```js
   import { initializeApp } from 'firebase/app'
   import { getFirestore } from 'firebase/firestore'

   const firebaseConfig = {
     // YOUR CONFIG HERE
   }

   const app = initializeApp(firebaseConfig)
   const db = getFirestore(app)

   export { db }
   ```
   Change from a default export to a named export `db`; all consumers must be updated (Step 4).

3. **`src/pages/PageHome.vue` — migrate Firebase calls and remove Vue 2 `filters`**

   - At the top of `<script>`, change the import:
     ```js
     // Before
     import db from 'src/boot/firebase'
     // After
     import { db } from 'src/boot/firebase'
     ```
   - Add modular Firestore imports:
     ```js
     import {
       collection, addDoc, deleteDoc, updateDoc,
       doc, query, orderBy, onSnapshot
     } from 'firebase/firestore'
     ```
   - Rewrite `addNewQweet()`:
     ```js
     async addNewQweet() {
       const newQweet = { content: this.newQweetContent, date: Date.now(), liked: false }
       const docRef = await addDoc(collection(db, 'qweets'), newQweet)
       console.log('Document written with ID: ', docRef.id)
       this.newQweetContent = ''
     }
     ```
   - Rewrite `deleteQweet(qweet)`:
     ```js
     async deleteQweet(qweet) {
       await deleteDoc(doc(db, 'qweets', qweet.id))
     }
     ```
   - Rewrite `toggleLiked(qweet)`:
     ```js
     async toggleLiked(qweet) {
       await updateDoc(doc(db, 'qweets', qweet.id), { liked: !qweet.liked })
     }
     ```
   - **Remove the `filters` option block entirely** (Vue 3 / Quasar v2 drops `filters`). Replace the pipe filter usage in the template:
     - Remove `{{ qweet.date | relativeDate }}` from the template.
     - Add a `computed` property or a `methods` helper `relativeDate(value)` that returns `formatDistance(value, new Date(), { addSuffix: true })`.
     - Replace the template binding with `{{ relativeDate(qweet.date) }}`.
   - Add `data()` field `unsubscribe: null` and store the `onSnapshot` return value; call `this.unsubscribe()` in `beforeUnmount()` (Vue 3 lifecycle hook name, replaces `beforeDestroy`).
   - Rewrite `mounted()` snapshot listener:
     ```js
     mounted() {
       const q = query(collection(db, 'qweets'), orderBy('date', 'desc'))
       this.unsubscribe = onSnapshot(q, snapshot => {
         snapshot.docChanges().forEach(change => {
           const qweetChange = { ...change.doc.data(), id: change.doc.id }
           if (change.type === 'added') this.qweets.unshift(qweetChange)
           if (change.type === 'modified') {
             const index = this.qweets.findIndex(q => q.id === qweetChange.id)
             if (index !== -1) Object.assign(this.qweets[index], qweetChange)
           }
           if (change.type === 'removed') {
             const index = this.qweets.findIndex(q => q.id === qweetChange.id)
             if (index !== -1) this.qweets.splice(index, 1)
           }
         })
       })
     },
     beforeUnmount() {
       if (this.unsubscribe) this.unsubscribe()
     }
     ```

4. **`quasar.conf.js` → `quasar.config.js` — rename and update for Quasar v2 / `@quasar/app-webpack` v4**

   - Rename the file from `quasar.conf.js` to `quasar.config.js`.
   - The `@quasar/app-webpack` v4 CLI looks for `quasar.config.js` by default.
   - Update the `framework` block: remove `importStrategy` (replaced by automatic tree-shaking in v2, no config key needed). The `lang` value `'en-us'` should be changed to `'en-US'` (locale string normalised in v2).
   - Update `extras` array: `'fontawesome-v5'` → `'fontawesome-v6'` to match the `@quasar/extras` v2 package naming (v2 dropped the v5 bundle alias). If staying on Font Awesome 5, keep `'fontawesome-v5'` — verify against `@quasar/extras` v2 release notes; this is the one item not fully confirmed from the read files alone.
   - The `extendWebpack` callback in `build` and `electron` sections, `devServer` shape, PWA manifest, animations array, and `electron.bundler: 'packager'` are all forward-compatible with `@quasar/app-webpack` v4 and require no changes.

5. **`babel.config.js` — verify preset name**

   The preset `@quasar/babel-preset-app` is still published under `@quasar/app-webpack` v4 with the same name. No change required, but confirm after `npm install` that the preset resolves correctly (it ships as a direct dependency of `@quasar/app-webpack`).

6. **Dependency installation and audit**
   - Delete `node_modules/` and `package-lock.json`.
   - Run `npm install`.
   - Run `npm audit` and resolve any remaining high/critical advisories in direct dependencies.

---

## Done when

- `npm install` completes without error on Node 18+.
- `quasar dev` (web mode) starts the app and all four operations — add qweet, delete qweet, toggle like, real-time listener — work against a live Firestore instance.
- `quasar dev -m electron` launches the desktop shell with no console errors related to Firebase or Quasar.
- `npm audit` reports zero high or critical vulnerabilities in direct dependencies.
- No `filters`-related Vue 3 warnings appear in the browser console.

---

## Out of scope

- Quasar v2 template/component audit beyond `PageHome.vue` and `MainLayout.vue` (the other pages — `PageAbout.vue`, `Error404.vue` — were not read and may also need minor Vue 3 fixes, but are not part of this plan).
- Cordova (`src-cordova/`) platform upgrades.
- Firebase Authentication migration (not used in any read source file).
- Adding automated tests (the `test` script is intentionally a no-op per `package.json`).
- Electron code-signing or cross-platform packaging changes beyond the version bump.
- Firestore security rules changes.
