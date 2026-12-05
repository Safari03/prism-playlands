/** Anonymous progress, independently mirrored in two game-scoped stores. */
const KEY = 'prism-playlands:v1';
const DATABASE = 'prism-playlands-v1';
export const DECORATIONS = Object.freeze([
  { id: 'sun', name: 'Sun badge', color: '#ffc857', need: 0, icon: '☀' },
  { id: 'leaf', name: 'Leaf badge', color: '#a7e36f', need: 3, icon: '❧' },
  { id: 'star', name: 'Star badge', color: '#d6b3ff', need: 8, icon: '★' },
  { id: 'cloud', name: 'Cloud badge', color: '#b6e8ff', need: 15, icon: '☁' },
  { id: 'moon', name: 'Moon badge', color: '#a8ead1', need: 25, icon: '☾' },
  { id: 'crown', name: 'Prism crown', color: '#ffb2ce', need: 40, icon: '♛' },
]);
const validId = value => typeof value === 'string' && /^[0-4]:[0-9]$/.test(value);
const finite = (n, fallback = 0) => typeof n === 'number' && Number.isFinite(n) ? n : fallback;
const count = n => Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(finite(n))));
export function fresh() {
  return { version: 1, generation: 0, completed: [], decoration: 'sun', volume: .5, calm: false, misses: {}, settingsAt: 0 };
}
export function clean(value) {
  const out = fresh();
  if (!value || typeof value !== 'object' || value.version !== 1) return out;
  out.generation = count(value.generation);
  out.completed = [...new Set(Array.isArray(value.completed) ? value.completed.filter(validId) : [])].sort();
  out.volume = Math.max(0, Math.min(1, finite(value.volume, .5)));
  out.calm = value.calm === true;
  out.settingsAt = count(value.settingsAt);
  if (value.misses && typeof value.misses === 'object') {
    for (const id of Object.keys(value.misses)) if (validId(id)) out.misses[id] = count(value.misses[id]);
  }
  if (DECORATIONS.some(d => d.id === value.decoration && d.need <= out.completed.length)) out.decoration = value.decoration;
  return out;
}
export function total(state) { return clean(state).completed.length; }
export function merge(a, b) {
  a = clean(a); b = clean(b);
  if (a.generation !== b.generation) return a.generation > b.generation ? a : b;
  const settings = b.settingsAt >= a.settingsAt ? b : a;
  const misses = { ...a.misses };
  for (const [id, n] of Object.entries(b.misses)) misses[id] = Math.max(misses[id] || 0, n);
  return clean({ ...settings, completed: [...new Set([...a.completed, ...b.completed])], misses });
}
export function unlockedWorlds(state) {
  const s = clean(state);
  const result = [true];
  for (let w = 1; w < 5; w++) result[w] = result[w - 1] && s.completed.filter(id => id.startsWith(`${w - 1}:`)).length >= 3;
  return result;
}
export function unlockedLevel(state, world) {
  if (!Number.isInteger(world) || !unlockedWorlds(state)[world]) return -1;
  const ids = clean(state).completed;
  let level = 0;
  while (level < 9 && ids.includes(`${world}:${level}`)) level++;
  return level;
}
export function reward(state, world, index) {
  const s = clean(state), id = `${world}:${index}`;
  if (validId(id) && !s.completed.includes(id)) s.completed.push(id);
  return clean(s);
}

export class Store {
  constructor(options = {}) {
    // Accessing storage itself can throw in private/restricted browser contexts.
    try { this.local = 'local' in options ? options.local : globalThis.localStorage; } catch { this.local = null; }
    try { this.indexedDB = 'indexedDB' in options ? options.indexedDB : globalThis.indexedDB; } catch { this.indexedDB = null; }
    this.state = fresh(); this.status = 'Ready'; this._db = null; this._serial = Promise.resolve();
    this.timeoutMs = Math.max(5, Math.min(2000, finite(options.timeoutMs, 400)));
    this._retryAfter = 0;
  }
  _run(fn) { const next = this._serial.then(fn, fn); this._serial = next.catch(() => {}); return next; }
  _drop(db = this._db) {
    if (db === this._db) this._db = null;
    try { db?.close(); } catch { /* Closing a failed connection is best effort. */ }
  }
  async _open() {
    if (!this.indexedDB || Date.now() < this._retryAfter) throw new Error('Unavailable');
    if (this._db) return this._db;
    return new Promise((resolve, reject) => {
      let request, settled = false;
      const fail = error => {
        if (settled) return;
        settled = true; clearTimeout(timer); this._drop();
        this._retryAfter = Date.now() + this.timeoutMs;
        reject(error || new Error('Unavailable'));
      };
      const timer = setTimeout(() => fail(new Error('Backup timeout')), this.timeoutMs);
      try { request = this.indexedDB.open(DATABASE, 1); } catch (error) { fail(error); return; }
      request.onupgradeneeded = () => {
        if (settled) { try { request.transaction?.abort(); } catch { /* Already stopped. */ } return; }
        try { if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress'); }
        catch (error) { fail(error); }
      };
      request.onerror = () => fail(request.error);
      request.onblocked = () => fail(new Error('Blocked'));
      request.onsuccess = () => {
        if (settled) { this._drop(request.result); return; }
        settled = true; clearTimeout(timer);
        const db = request.result; this._db = db;
        db.onversionchange = db.onclose = db.onerror = () => this._drop(db);
        resolve(db);
      };
    });
  }
  async _idb(mode, value) {
    const db = await this._open();
    return new Promise((resolve, reject) => {
      let tx, result, settled = false;
      const fail = error => {
        if (settled) return;
        settled = true; clearTimeout(timer);
        // Mark settled before abort: some implementations call onabort synchronously.
        try { tx?.abort(); } catch { /* Already ended. */ }
        this._drop(db); this._retryAfter = Date.now() + this.timeoutMs;
        reject(error || new Error('Unavailable'));
      };
      const timer = setTimeout(() => fail(new Error('Backup timeout')), this.timeoutMs);
      try {
        tx = db.transaction('progress', mode);
        const object = tx.objectStore('progress'), request = object.get('state');
        request.onsuccess = () => {
          if (settled) return;
          result = mode === 'readonly' ? request.result : merge(value, request.result);
          if (mode !== 'readonly') { try { object.put(result, 'state'); } catch (error) { fail(error); } }
        };
        request.onerror = () => fail(request.error);
        tx.oncomplete = () => { if (settled) return; settled = true; clearTimeout(timer); resolve(result); };
        tx.onerror = tx.onabort = () => fail(tx.error);
      } catch (error) { fail(error); }
    });
  }
  async _read() {
    let localState = null, localOK = false;
    try {
      if (!this.local) throw new Error('Unavailable');
      const raw = this.local.getItem(KEY); localOK = true;
      if (raw !== null) localState = clean(JSON.parse(raw));
    } catch { /* Independent backup remains usable. */ }
    let backupState = null, backupOK = false;
    try { backupState = clean(await this._idb('readonly')); backupOK = true; } catch { /* Local store remains usable. */ }
    return { state: merge(localState, backupState), available: localOK || backupOK };
  }
  async _write(state) {
    let localOK = false, backupOK = false;
    try { state = merge(state, JSON.parse(this.local?.getItem(KEY) || 'null')); } catch { /* Use validated state. */ }
    try { state = await this._idb('readwrite', state); backupOK = true; } catch { /* Local store remains usable. */ }
    // Re-read after the asynchronous transaction: a different tab may have reset.
    try {
      if (!this.local) throw new Error('Unavailable');
      let latest = null;
      try { latest = JSON.parse(this.local.getItem(KEY) || 'null'); } catch { /* Repair corrupt JSON. */ }
      state = merge(state, latest);
      this.local.setItem(KEY, JSON.stringify(state)); localOK = true;
    } catch { /* Report below. */ }
    this.status = localOK && backupOK ? 'Saved on this device' : localOK ? 'Saved on this device — backup unavailable' : backupOK ? 'Saved on this device — backup only' : 'Not saving right now';
    this.state = state;
    return clean(state);
  }
  async load() {
    return this._run(async () => {
      const read = await this._read(); this.state = merge(this.state, read.state);
      // Heal the surviving mirror after a failed or corrupt write.
      return this._write(this.state);
    });
  }
  async save(state) {
    const requested = clean(state);
    return this._run(async () => {
      const read = await this._read();
      return this._write(merge(merge(this.state, requested), read.state));
    });
  }
  async reset() {
    return this._run(async () => {
      const read = await this._read();
      const generation = Math.max(this.state.generation, read.state.generation) + 1;
      return this._write({ ...fresh(), generation });
    });
  }
}
