// Połączenie gry z Supabase (baza + anonimowe logowanie + Realtime).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './supabase-config.js';

const POLL = 5000; // zapasowe odświeżanie, gdyby Realtime się rozłączył

export async function connect() {
  if (SUPABASE_URL === 'WKLEJ' || SUPABASE_KEY === 'WKLEJ') { console.warn('Uzupełnij supabase-config.js'); return null; }

  // każda karta = osobny gracz
  let tab = sessionStorage.getItem('tab');
  if (!tab) { tab = crypto.randomUUID(); sessionStorage.setItem('tab', tab); }
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: sessionStorage, storageKey: 'impostor-' + tab } });

  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    session = data.session;
  }

  let token = session.access_token;
  sb.auth.onAuthStateChange((_, s) => { if (s) token = s.access_token; });

  const check = ({ data, error }) => {
    if (!error) return data;
    if (error.code === '42501') throw Object.assign(new Error(error.message), { code: 'permission-denied' });
    throw error;
  };
  const snap = (id, row) => ({ id, exists: !!row, data: () => row || undefined, metadata: { fromCache: false } });

  // nasłuch: pobierz od razu, potem po każdej zmianie w tabeli i co kilka sekund
  function watch(table, load, next, onError) {
    let stopped = false, loaded = false, running = false, again = false;
    const refresh = async () => {
      if (stopped) return;
      if (running) { again = true; return; }
      running = true;
      try {
        const result = await load();
        if (!stopped) { loaded = true; next(result); }
      } catch (e) {
        console.error(e);
        if (!loaded && !stopped) { stop(); onError && onError(e); }
      }
      running = false;
      if (again) { again = false; refresh(); }
    };
    const channel = sb.channel(table + '-' + crypto.randomUUID())
      .on('postgres_changes', { event: '*', schema: 'public', table }, refresh)
      .subscribe(status => { if (status === 'SUBSCRIBED') refresh(); });
    const timer = setInterval(refresh, POLL);
    function stop() { stopped = true; clearInterval(timer); sb.removeChannel(channel); }
    refresh();
    return stop;
  }

  function roomRef(code) {
    const get = async () => {
      const row = check(await sb.from('rooms').select('*').eq('code', code).maybeSingle());
      return snap(code, row);
    };
    return {
      get,
      set: async v => check(await sb.from('rooms').insert({ ...v, code })),
      update: async v => check(await sb.from('rooms').update(v).eq('code', code)),
      delete: async () => check(await sb.from('rooms').delete().eq('code', code)),
      onSnapshot: (next, error) => watch('rooms', get, next, error),
      collection: () => playersRef(code)
    };
  }

  function playerRef(room, uid) {
    return {
      update: async v => check(await sb.from('players').update(v).eq('room', room).eq('uid', uid)),
      set: async v => check(await sb.from('players').upsert({ ...v, room, uid }, { onConflict: 'room,uid' })),
      delete: async () => check(await sb.from('players').delete().eq('room', room).eq('uid', uid))
    };
  }

  function playersRef(room) {
    const get = async () => ({ docs: check(await sb.from('players').select('*').eq('room', room)).map(p => snap(p.uid, p)) });
    return { get, doc: uid => playerRef(room, uid), onSnapshot: (next, error) => watch('players', get, next, error) };
  }

  const roomsRef = () => {
    const get = async () => ({ docs: check(await sb.from('rooms').select('*')).map(r => snap(r.code, r)) });
    return { get, onSnapshot: (next, error) => watch('rooms', get, next, error) };
  };

  return {
    uid: session.user.id,
    // zamykanie karty: keepalive pozwala dokończyć żądanie po zniknięciu strony
    bye: room => {
      fetch(SUPABASE_URL + '/rest/v1/players?room=eq.' + encodeURIComponent(room) + '&uid=eq.' + session.user.id,
        { method: 'DELETE', keepalive: true, headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token } }).catch(() => {});
    },
    roles: {
      add: async rows => check(await sb.from('roles').insert(rows)),
      mine: async (room, round, uid) => {
        const row = check(await sb.from('roles').select('impostor,text').match({ room, round, uid }).maybeSingle());
        if (!row) throw new Error('Brak karty');
        return row;
      }
    },
    doc: path => { const p = path.split('/'); return p.length === 2 ? roomRef(p[1]) : playerRef(p[1], p[3]); },
    collection: path => { const p = path.split('/'); return p.length === 1 ? roomsRef() : playersRef(p[1]); }
  };
}
