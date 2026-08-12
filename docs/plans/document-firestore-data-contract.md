I now have a complete, verified picture of every Firestore reference in the repository. I have enough information to write the plan.

---

## Problem

No document describes which Firestore collections and fields the app depends on. Reads and writes are scattered across `src/pages/PageHome.vue` and the boot/initialisation layer, so a field or collection rename can silently break the feed (as already happened). Developers have no single reference to consult before making changes.

## Approach

Create `docs/data-contract.md` that catalogues every Firestore collection, every document field, the operation type (read/write/delete/subscribe), and the exact source file + line where each occurs. The document is derived from a full survey of all Firestore call sites, which are exclusively in `src/pages/PageHome.vue` and `src/boot/firebase.js`. All other files (layouts, App.vue, electron wrappers, cordova config, build config) contain no Firestore operations.

## Steps

1. **Create `docs/` directory** (it does not yet exist) by placing the new file inside it.

2. **Create `docs/data-contract.md`** with the following content, verified line-by-line against the source:

   ```markdown
   # Firestore Data Contract

   This document lists every Firestore collection and field the application reads
   or writes, with the source file and line number for each reference.
   It must be updated whenever a collection or field name changes.

   ## Initialisation

   | File | What it does |
   |------|-------------|
   | `src/boot/firebase.js` (lines 1–12) | Imports `firebase/app` and `firebase/firestore`, initialises the Firebase app with `firebaseConfig`, creates the `db` instance (`firebase.firestore()`), and exports it as the default export used by all other modules. |

   Firebase SDK version: `firebase ^8.2.4` (see `package.json`).
   Config object location: `src/boot/firebase.js` — replace the `// YOUR CONFIG HERE`
   placeholder with the project's Firebase web-app config snippet.

   ---

   ## Collections

   ### `qweets`

   The only collection in use. Every document represents a single "qweet" (post).

   #### Document fields

   | Field | Type | Description |
   |-------|------|-------------|
   | `content` | `string` | The text body of the qweet (max 280 characters). |
   | `date` | `number` | Unix timestamp (milliseconds) set to `Date.now()` at creation time. Used for ordering. |
   | `liked` | `boolean` | Whether the qweet has been liked. Defaults to `false` on creation. |

   > **Note:** `id` is the Firestore auto-generated document ID. It is not stored
   > as a document field; it is read from `change.doc.id` in the snapshot listener
   > and attached to the in-memory object at runtime.

   ---

   #### Operations — `src/pages/PageHome.vue`

   | Line | Operation | Collection | Fields involved | Method |
   |------|-----------|------------|-----------------|--------|
   | 141 | **Write** (add) | `qweets` | `content`, `date`, `liked` | `db.collection('qweets').add(newQweet)` |
   | 149 | **Delete** | `qweets` | _(document ID only)_ | `db.collection('qweets').doc(qweet.id).delete()` |
   | 156–160 | **Write** (update) | `qweets` | `liked` | `db.collection('qweets').doc(qweet.id).update({ liked: !qweet.liked })` |
   | 174–193 | **Read** (realtime listener) | `qweets` | `content`, `date`, `liked`, `id` (doc ID) | `db.collection('qweets').orderBy('date').onSnapshot(...)` |

   The snapshot listener (line 174) handles three change types:
   - `added` — prepends the new document to the local `qweets` array.
   - `modified` — merges changed fields into the existing array entry matched by `id`.
   - `removed` — splices the document out of the local array by `id`.

   ---

   ## Files with no Firestore operations

   | File | Notes |
   |------|-------|
   | `src/layouts/MainLayout.vue` | UI/navigation only |
   | `src/App.vue` | Root component, `<router-view />` only |
   | `src/pages/PageAbout.vue` | Static about page |
   | `src/pages/Error404.vue` | 404 error page |
   | `src-electron/main-process/electron-main.js` | Electron main process |
   | `src-electron/main-process/electron-main.dev.js` | Electron dev tools setup |
   | `src-cordova/config.xml` | Cordova app config |
   | `src-cordova/package.json` | Cordova dependencies |
   | `quasar.conf.js` | Build config — references `'firebase'` boot name only |

   ---

   ## Indexes

   The realtime listener in `src/pages/PageHome.vue` line 174 calls
   `.orderBy('date')` on the `qweets` collection. Firestore creates a default
   single-field index on every field automatically, so no composite index is
   required for this query.

   ---

   ## Renaming checklist

   Before renaming any collection or field, update **all** of the following in
   one atomic commit:

   1. The field/collection string in `src/pages/PageHome.vue` (every occurrence in the table above).
   2. This document (`docs/data-contract.md`).
   ```

## Done when

`docs/data-contract.md` exists in the repository and lists:
- the `qweets` collection with its three document fields (`content`, `date`, `liked`) and the auto-generated `id`,
- all four Firestore call sites in `src/pages/PageHome.vue` (lines 141, 149, 156, 174) with operation type and fields,
- the `src/boot/firebase.js` initialisation details,
- a table of all files confirmed to contain no Firestore operations,
- a renaming checklist so future renames cannot break the feed silently.

## Out of scope

- Adding runtime schema validation or TypeScript types for Firestore documents.
- Changing any existing source code (no reads, writes, or collection names are modified).
- Firestore security rules (none exist in this repository).
- Authentication or any Firebase service other than Firestore.
- CI enforcement that keeps the contract in sync automatically.
