## Problem

There are zero unit tests in the codebase. The `package.json` `test` script is a no-op stub (`echo "No test specified" && exit 0`). The critical components — `src/pages/PageHome.vue` (the most logic-heavy file, containing `addNewQweet`, `deleteQweet`, `toggleLiked`, the Firestore `onSnapshot` handler, and the `relativeDate` filter), `src/pages/PageAbout.vue`, `src/pages/Error404.vue`, `src/layouts/MainLayout.vue`, and `src/router/routes.js` — have no test coverage at all.

## Approach

Install Jest + Vue Test Utils (compatible with Vue 2 / Quasar v1) and `babel-jest` so Jest can consume the existing Babel config. Mock `src/boot/firebase.js` at the module level so no real Firebase SDK is invoked. Write one spec file per component/module, covering the component's data shape, computed/method logic, and the `relativeDate` filter. No functional source files change.

**Tech choices:**
- `jest` + `@vue/test-utils` (Vue 2 flavour, `^1.x`) — standard pairing for Quasar v1 (Vue 2) projects.
- `babel-jest` + `vue-jest` — to transform `.vue` SFCs and ES module source through the existing `babel.config.js` (`@quasar/babel-preset-app`).
- Jest module name mapper stubs for Quasar component imports and CSS/asset imports that Jest cannot process.
- A manual mock of `src/boot/firebase.js` returning a spy-friendly fake Firestore so tests never hit the network.

## Steps

1. **Add dev dependencies to `package.json`**
   Add under `"devDependencies"`:
   ```
   "jest": "^27.x",
   "babel-jest": "^27.x",
   "vue-jest": "^4.x",
   "@vue/test-utils": "^1.x"
   ```
   Update the `"test"` script to `"jest --coverage"`.

2. **Add Jest configuration block to `package.json`** (or a `jest.config.js` at root):
   ```json
   {
     "testEnvironment": "jsdom",
     "transform": {
       "^.+\\.vue$": "vue-jest",
       "^.+\\.js$": "babel-jest"
     },
     "moduleNameMapper": {
       "^src/(.*)$": "<rootDir>/src/$1",
       "^layouts/(.*)$": "<rootDir>/src/layouts/$1",
       "^pages/(.*)$": "<rootDir>/src/pages/$1",
       "^quasar$": "<rootDir>/tests/__mocks__/quasar.js",
       "\\.(css|sass|scss)$": "<rootDir>/tests/__mocks__/fileMock.js"
     },
     "collectCoverageFrom": ["src/**/*.{vue,js}", "!src/boot/firebase.js", "!src/css/**"],
     "coverageThreshold": { "global": { "lines": 20 } }
   }
   ```

3. **Create `tests/__mocks__/quasar.js`**
   Export a minimal stub that satisfies `import { … } from 'quasar'` used by Quasar auto-import and `@vue/test-utils` global stubs config. At minimum export an empty object as default; individual Quasar components used by the SFCs under test (e.g. `QPage`, `QBtn`, `QInput`, `QList`, `QItem`, etc.) are stubbed via `shallowMount` so the mock can be minimal.

4. **Create `tests/__mocks__/fileMock.js`**
   ```js
   module.exports = {}
   ```

5. **Create `tests/__mocks__/firebase.js`** (manual mock for `src/boot/firebase.js`)**
   Export a fake `db` object with jest spy functions:
   ```js
   const mockCollection = {
     add: jest.fn().mockResolvedValue({ id: 'new-id' }),
     doc: jest.fn().mockReturnThis(),
     delete: jest.fn().mockResolvedValue(),
     update: jest.fn().mockResolvedValue(),
     orderBy: jest.fn().mockReturnThis(),
     onSnapshot: jest.fn()
   }
   const db = { collection: jest.fn(() => mockCollection) }
   module.exports = { __esModule: true, default: db, mockCollection }
   ```
   Place at `tests/__mocks__/src/boot/firebase.js` **or** use `jest.mock('src/boot/firebase.js', …)` directly in each spec.

6. **Create `tests/unit/router.routes.spec.js`**
   Import `src/router/routes.js`. Assert:
   - Array has 2 top-level entries.
   - First entry has `path: '/'` and a `children` array with 2 children named `'Home'` and `'About'`.
   - Last entry has `path: '*'` (catch-all).

7. **Create `tests/unit/PageAbout.spec.js`**
   Use `shallowMount` with a local Vue instance. Assert:
   - Component `name` is `'PageAbout'`.
   - Renders without throwing.

8. **Create `tests/unit/Error404.spec.js`**
   Use `shallowMount`. Assert:
   - Component `name` is `'Error404'`.
   - Rendered HTML contains the text `'404'`.
   - Renders a `q-btn` stub with `to="/"`.

9. **Create `tests/unit/MainLayout.spec.js`**
   Use `shallowMount` with `mocks: { $route: { name: 'Home' } }`. Assert:
   - Component initial `data()` returns `{ left: false, right: false }`.
   - Toggling `left` in the component instance changes the value.

10. **Create `tests/unit/PageHome.spec.js`** — the most coverage-dense file. Use `shallowMount` with `jest.mock('src/boot/firebase.js', …)` at the top. Assert:
    - Initial `data()` has `newQweetContent: ''` and `qweets: []`.
    - **`addNewQweet`**: set `wrapper.vm.newQweetContent = 'hello'`, call `wrapper.vm.addNewQweet()`, assert `db.collection` was called with `'qweets'`, mock's `add` was called with an object containing `{ content: 'hello', liked: false }`, and `newQweetContent` is reset to `''`.
    - **`addNewQweet` guard**: with empty content the `q-btn` `disable` prop is truthy.
    - **`deleteQweet`**: call `wrapper.vm.deleteQweet({ id: 'abc' })`, assert `db.collection('qweets').doc('abc').delete` was invoked.
    - **`toggleLiked`**: call with `{ id: 'xyz', liked: false }`, assert `update` was called with `{ liked: true }`. Call again with `liked: true`, assert called with `{ liked: false }`.
    - **`relativeDate` filter**: call `PageHome.filters.relativeDate(Date.now() - 60000)` and assert the returned string is a non-empty string (avoids any date-fns import issues while exercising the filter path).
    - **`onSnapshot` handler**: call `wrapper.vm.$options.mounted[0].call(wrapper.vm)` (or trigger `mounted` manually), capture the callback passed to `onSnapshot`, simulate `added`/`modified`/`removed` change types and assert `qweets` array is mutated correctly.

## Done when

- `npm test` exits zero.
- Jest reports **≥ 20 % line coverage** across `src/**/*.{vue,js}` (excluding `src/boot/firebase.js` and CSS).
- All added files are under `tests/unit/` and `tests/__mocks__/`; no file under `src/` is modified.

## Out of scope

- End-to-end or integration tests.
- Testing the actual Firebase connection or Firestore security rules.
- `src-electron/` and `src-cordova/` platform code (not explored within budget).
- `src/App.vue` (file not read within budget; it is the root mount shim and contains no logic).
- `src/router/index.js` (not read within budget; it is a thin Vue Router factory with no testable logic beyond routes).
- Any changes to `quasar.conf.js`, `babel.config.js`, or other build config files.
