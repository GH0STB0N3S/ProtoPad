/**
 * store.js — ProtoPad
 * Single source of state truth. All state mutations go through here.
 * Views never read from or write to localStorage directly.
 * Views never mutate state objects — they call store methods.
 *
 * Depends on: config
 * May be imported by: router, views (read-only via getDoc / listDocs)
 */

const store = (() => {
  // ── Private state ────────────────────────────────────────────────────────────
  let _docs = {};   // { [id]: doc }
  let _saveTimer = null;

  // ── Persistence ──────────────────────────────────────────────────────────────
  function _load() {
    try {
      const raw = localStorage.getItem(config.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        _docs = parsed.docs ?? {};
      }
    } catch (error) {
      console.warn('[store] Failed to load from localStorage:', error);
      _docs = {};
    }
  }

  function _persist() {
    try {
      localStorage.setItem(config.STORAGE_KEY, JSON.stringify({ docs: _docs }));
    } catch (error) {
      console.warn('[store] Failed to save to localStorage:', error);
    }
  }

  function _scheduleSave() {
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(_persist, config.SAVE_DEBOUNCE_MS);
  }

  // ── Document factory helpers ─────────────────────────────────────────────────
  function _makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function _validateDoc(doc) {
    if (!doc || typeof doc !== 'object') return false;
    if (typeof doc.id !== 'string' || !doc.id) return false;
    if (typeof doc.type !== 'string' || !doc.type) return false;
    if (typeof doc.title !== 'string') return false;
    return true;
  }

  // ── Public API ───────────────────────────────────────────────────────────────
  /**
   * createDoc(type, title, extraFields) → doc
   * Validates and stores a new document.
   */
  function createDoc(type, title, extraFields = {}) {
    if (typeof type !== 'string' || !type) throw new Error('createDoc: type required');
    if (typeof title !== 'string') throw new Error('createDoc: title must be string');

    const doc = Object.assign({
      id:        _makeId(),
      type,
      title:     title || 'Untitled',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }, extraFields);

    _docs[doc.id] = doc;
    _scheduleSave();
    return doc;
  }

  /**
   * updateDoc(id, fields) → doc | null
   * Merges fields into existing doc. Never mutates the caller's object.
   */
  function updateDoc(id, fields) {
    if (!_docs[id]) {
      console.warn('[store] updateDoc: unknown id', id);
      return null;
    }
    _docs[id] = Object.assign({}, _docs[id], fields, {
      id,                       // id is immutable
      updatedAt: Date.now(),
    });
    _scheduleSave();
    return _docs[id];
  }

  /**
   * deleteDoc(id) → boolean
   */
  function deleteDoc(id) {
    if (!_docs[id]) return false;
    delete _docs[id];
    _scheduleSave();
    return true;
  }

  /**
   * getDoc(id) → doc | null
   * Returns a frozen copy — callers must not mutate.
   */
  function getDoc(id) {
    const doc = _docs[id];
    return doc ? Object.freeze(Object.assign({}, doc)) : null;
  }

  /**
   * listDocs() → doc[]
   * Returns all docs sorted newest-first.
   */
  function listDocs() {
    return Object.values(_docs)
      .map(doc => Object.freeze(Object.assign({}, doc)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  // ── Init ─────────────────────────────────────────────────────────────────────
  _load();

  return Object.freeze({
    createDoc,
    updateDoc,
    deleteDoc,
    getDoc,
    listDocs,
  });
})();
