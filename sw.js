// Service worker of the Hafs reader.
// The Warsh reader is on the same site (halouly.github.io). Its service worker removes every cache it does not know,
// so this app keeps its offline files in a database of its own (IndexedDB "hafs-offline") and never opens, lists or deletes any cache.
const VERSION = 'hafs-v1'; // change this when you upload new files
const DB = 'hafs-offline', STORE = 'files';
const FILES = ['./', './index.html', './engine.js', './manifest.json', './tajweed-config.json', './fonts/KFGQPC-Hafs-V30.ttf', './icons/icon-192.png', './icons/icon-512.png'];
for (let i = 1; i <= 114; i++) FILES.push(`./data/${i}.json`);
// Translations, word meanings and timings that were opened once can be read again offline
const APIS = ['api.alquran.cloud', 'api.quran.com', 'quranenc.com', 'api.quranpedia.net', 'www.mp3quran.net'];

let db;
function store(mode, work) {
    db = db || new Promise((ok, no) => {
        const open = indexedDB.open(DB, 1);
        open.onupgradeneeded = () => open.result.createObjectStore(STORE);
        open.onsuccess = () => { open.result.onclose = () => { db = null; }; ok(open.result); };
        open.onerror = () => { db = null; no(open.error); };
    });
    return db.then(d => new Promise((ok, no) => {
        const tx = d.transaction(STORE, mode), req = work(tx.objectStore(STORE));
        tx.oncomplete = () => ok(req && req.result);
        tx.onerror = tx.onabort = () => no(tx.error);
    }));
}
const keyOf = url => { const u = new URL(url, self.registration.scope); if (u.origin === location.origin) u.search = ''; u.hash = ''; return u.href; }; // data/1.json?v=123 is data/1.json
async function keep(url, response) {
    const file = { type: response.headers.get('Content-Type') || '', body: await response.arrayBuffer() };
    await store('readwrite', s => s.put(file, keyOf(url)));
}
async function kept(url) {
    const file = await store('readonly', s => s.get(keyOf(url)));
    return file && new Response(file.body, { headers: { 'Content-Type': file.type } });
}
async function saveFiles() {
    for (let i = 0; i < FILES.length; i += 12) await Promise.all(FILES.slice(i, i + 12).map(async f => {
        const res = await fetch(f, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`${f}: ${res.status}`);
        await keep(f, res);
    }));
}

self.addEventListener('install', e => { e.waitUntil(saveFiles().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', e => { if (e.data === 'save-files') e.waitUntil(saveFiles().catch(() => {})); });

// Always the newest file from the network; the kept copy when offline. Recitations go straight to the network.
self.addEventListener('fetch', e => {
    const url = new URL(e.request.url);
    const mine = url.href.startsWith(self.registration.scope);
    if (e.request.method !== 'GET' || e.request.headers.has('range') || (!mine && !APIS.includes(url.hostname))) return;
    e.respondWith((async () => {
        try {
            const res = await fetch(e.request);
            if (res.ok && res.type !== 'opaque') { const copy = res.clone(); e.waitUntil(keep(url.href, copy).catch(() => {})); return res; }
            return (mine && res.status >= 500 && await kept(url.href)) || res;
        } catch (err) {
            const copy = await kept(url.href).catch(() => null);
            if (copy) return copy;
            throw err;
        }
    })());
});
