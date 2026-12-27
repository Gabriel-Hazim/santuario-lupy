/* Almacenamiento seguro offline: IndexedDB (fotos/audio) + localStorage */
(function (window) {
  'use strict';

  const DB_NAME = 'LutfiaSantuarioDB';
  const DB_VERSION = 1;
  const STORE_PHOTOS = 'photos';
  const STORE_TRACKS = 'tracks';

  const memoryFallback = {
    photos: new Map(),
    tracks: new Map(),
    kv: new Map()
  };

  let dbPromise = null;
  let idbUnavailable = false;

  function openDB() {
    if (idbUnavailable) return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    if (!('indexedDB' in window) || !window.indexedDB) {
      idbUnavailable = true;
      return Promise.resolve(null);
    }

    dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
            db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_TRACKS)) {
            db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          idbUnavailable = true;
          resolve(null);
        };
        req.onblocked = () => resolve(null);
      } catch (_err) {
        idbUnavailable = true;
        resolve(null);
      }
    });
    return dbPromise;
  }

  /* Mezcla registros persistidos en IndexedDB con cualquier registro en memoria de la sesion */
  function mergeRecords(storeName, idbItems) {
    const map = new Map();
    (Array.isArray(idbItems) ? idbItems : []).forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    memoryFallback[storeName].forEach((item, id) => {
      if (!map.has(id)) map.set(id, item);
    });
    return Array.from(map.values());
  }

  function idbGetAll(storeName) {
    return openDB().then((db) => {
      if (!db) {
        return Array.from(memoryFallback[storeName].values());
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          const req = store.getAll();
          req.onsuccess = () => resolve(mergeRecords(storeName, req.result));
          req.onerror = () => resolve(mergeRecords(storeName, []));
        } catch (_err) {
          resolve(mergeRecords(storeName, []));
        }
      });
    });
  }

  function idbPut(storeName, record) {
    return openDB().then((db) => {
      if (!db) {
        memoryFallback[storeName].set(record.id, Object.assign({}, record, { volatile: true }));
        return { ok: true, mode: 'memory', error: null };
      }
      return new Promise((resolve) => {
        let settled = false;
        const finish = (res) => {
          if (settled) return;
          settled = true;
          resolve(res);
        };
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).put(record);
          tx.oncomplete = () => {
            memoryFallback[storeName].delete(record.id);
            finish({ ok: true, mode: 'indexeddb', error: null });
          };
          tx.onerror = () => {
            const errName = (tx.error && tx.error.name) || 'idb_error';
            memoryFallback[storeName].set(record.id, Object.assign({}, record, { volatile: true }));
            finish({ ok: false, mode: 'memory', error: errName });
          };
          tx.onabort = () => {
            const errName = (tx.error && tx.error.name) || 'QuotaExceededError';
            memoryFallback[storeName].set(record.id, Object.assign({}, record, { volatile: true }));
            finish({ ok: false, mode: 'memory', error: errName });
          };
        } catch (err) {
          memoryFallback[storeName].set(record.id, Object.assign({}, record, { volatile: true }));
          finish({ ok: false, mode: 'memory', error: (err && err.name) || 'exception' });
        }
      });
    });
  }

  function idbDelete(storeName, id) {
    memoryFallback[storeName].delete(id);
    return openDB().then((db) => {
      if (!db) return true;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_err) {
          resolve(false);
        }
      });
    });
  }

  function getJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (_err) {
      if (memoryFallback.kv.has(key)) return memoryFallback.kv.get(key);
      return fallback;
    }
  }

  function setJSON(key, value) {
    memoryFallback.kv.set(key, value);
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function removeItem(key) {
    memoryFallback.kv.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch (_err) {
      /* noop */
    }
  }

  /* Redimensiona imagen en canvas a maxSide JPEG para cuidar RAM y espacio movil */
  function resizeImageToDataUrl(file, maxSide, quality) {
    const side = maxSide || 720;
    const q = quality || 0.84;
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('El archivo seleccionado no es una imagen válida.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            reject(new Error('La imagen está vacía.'));
            return;
          }
          if (Math.max(w, h) > side) {
            const ratio = side / Math.max(w, h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#070B18';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', q));
          } catch (_err) {
            reject(new Error('No se pudo optimizar la imagen.'));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function formatFileTitle(name) {
    const clean = String(name || 'Sin título')
      .replace(/\.[^/.]+$/, '')
      .replace(/^\d+[\s._-]+/, '')
      .replace(/[_\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return 'Recuerdo especial';
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|flac)$/i;
  function isValidAudioFile(file) {
    if (!file) return false;
    const type = String(file.type || '').toLowerCase();
    if (type.startsWith('audio/')) return true;
    return AUDIO_EXT_RE.test(String(file.name || ''));
  }

  window.LupyStorage = {
    getJSON,
    setJSON,
    removeItem,
    resizeImageToDataUrl,
    formatFileTitle,
    isValidAudioFile,
    listPhotos: () => idbGetAll(STORE_PHOTOS),
    savePhoto: (record) => idbPut(STORE_PHOTOS, record),
    deletePhoto: (id) => idbDelete(STORE_PHOTOS, id),
    listTracks: () => idbGetAll(STORE_TRACKS),
    saveTrack: (record) => idbPut(STORE_TRACKS, record),
    deleteTrack: (id) => idbDelete(STORE_TRACKS, id)
  };
})(window);
