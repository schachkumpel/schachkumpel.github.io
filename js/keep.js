// Puzzle progress is kept in this browser and, where Claude offers it, in a private place that belongs to the person's account.
// read(): the progress here. adopt(x): newer progress from the account. n counts finished puzzles, so the larger n is the newer one.
export function keeper(name, { read, adopt }) {
  let doc = null, ready = false, off = false, timer = 0, busy = false, again = false;
  const later = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(push, ms); };
  async function push() {
    clearTimeout(timer); timer = 0;
    if (!ready || off) return;
    if (busy) { again = true; return; }
    busy = true;
    try { await doc.set(JSON.parse(JSON.stringify(read()))); }
    catch (e) { if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') later(9000 + Math.random() * 5000); else off = true; }
    busy = false;
    if (again) { again = false; later(300); }
  }
  (async () => {
    if (!self.claude?.use) return;
    const [db, user] = await Promise.all([self.claude.use('db'), self.claude.use('user')]), id = db && user ? await user.id() : null;
    if (!id) return;
    doc = db.doc(`data/users/${id}/${name}`);
    doc.onSnapshot(snap => {
      const there = snap.exists ? snap.data() : null;
      if (there && there.n > (read().n || 0)) adopt(JSON.parse(JSON.stringify(there)));
      if (snap.metadata?.fromCache) return;
      ready = true;
      if ((read().n || 0) > (there?.n || 0)) later();
    }, () => { off = true; });
  })().catch(() => { off = true; });
  addEventListener('visibilitychange', () => { if (document.hidden && timer) push(); });
  return { save: () => later(), account: () => ready && !off };
}
