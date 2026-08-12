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
