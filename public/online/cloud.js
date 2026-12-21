/* NEON SURVIVOR: cuentas, hangar, clasificación y cooperativo por Internet. */
(() => {
    'use strict';
    const moduleURL = new URL('sdk.js', document.currentScript.src).href;
    let client = null, session = null, init = null, ticket = null;
    const state = { configured: false, signedIn: false, name: '', lan: false, supportFormId: '' };
    const status = () => ({ ...state });
    const emit = () => setTimeout(() => window.dispatchEvent(new CustomEvent('neon:account', { detail: status() })), 0);
    function syncSession(next) { session = next; state.signedIn = !!next; state.name = next?.user?.user_metadata?.display_name || ''; emit() }
    function ready() {
        if (init) return init;
        return init = (async () => {
            if (!['http:', 'https:'].includes(location.protocol)) return status();
            try {
                const res = await fetch('/api/config', { cache: 'no-store', signal: AbortSignal.timeout(4500) });
                if (!res.ok) return status();
                const { supabase, lan, supportFormId } = await res.json(); state.lan = !!lan;
                state.supportFormId = typeof supportFormId === 'string' && /^[a-zA-Z0-9]{6,24}$/.test(supportFormId) ? supportFormId : '';
                if (!supabase?.url || !supabase?.key) { emit(); return status() }
                const { createClient } = await import(moduleURL);
                client = createClient(supabase.url, supabase.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'neon-survivor-auth-v3' } });
                state.configured = true;
                client.auth.onAuthStateChange((event, next) => { if (event === 'SIGNED_OUT') ticket = null; syncSession(next) });
                const { data } = await client.auth.getSession(); syncSession(data?.session || null);
            } catch { emit() }
            return status()
        })()
    }
    function why(error) {
        const raw = String(error?.message || 'No se pudo completar la operación.');
        const known = {
            'Invalid login credentials': 'Usuario o contraseña incorrectos.',
            'Email not confirmed': 'El acceso para este usuario todavía no está activado.',
            'User already registered': 'Ese nombre de usuario ya está en uso.'
        };
        return known[raw] || raw;
    }
    async function need(account = true) {
        await ready();
        if (!client) throw Error('Esta copia no tiene Supabase configurado.');
        if (account && !session) throw Error('Inicia sesión con tu piloto para continuar.');
        return client;
    }
    async function rpc(name, args = {}, account = true) {
        const db = await need(account);
        const { data, error } = await db.rpc(name, args);
        if (error) throw Object.assign(Error(why(error)), { code: error.code });
        return data;
    }
    function pilotName(value) {
        const name = String(value ?? '').trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(name)) throw Error('Usa de 3 a 24 letras sin tildes, números o guiones bajos.');
        return name;
    }
    const pilotLogin = name => name + '@pilots.neon-survivor.example.com';
    async function signUp(username, password) {
        const name = pilotName(username);
        const db = await need(false);
        const { data, error } = await db.auth.signUp({ email: pilotLogin(name), password, options: { data: { display_name: name } } });
        if (error) throw Error(why(error));
        if (!data.session) throw Error('No se pudo completar el alta. No se ha iniciado sesión.');
        syncSession(data.session); return status();
    }
    async function signIn(username, password) {
        const db = await need(false);
        const { data, error } = await db.auth.signInWithPassword({ email: pilotLogin(pilotName(username)), password });
        if (error) throw Error(why(error)); syncSession(data.session); return status();
    }
    async function requestSupport(username, replyTo) {
        await ready();
        if (!state.supportFormId) throw Error('El formulario de soporte todavía no está disponible.');
        const res = await fetch('https://formspree.io/f/' + state.supportFormId, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ username: pilotName(username), email: replyTo.trim(), message: 'Solicitud de recuperación de cuenta en NEON SURVIVOR.' }),
            signal: AbortSignal.timeout(10000)
        });
        if (!res.ok) throw Error('No se pudo enviar la solicitud. Inténtalo más tarde.');
    }
    async function signOut() {
        const db = await need(false);
        const { error } = await db.auth.signOut();
        if (error) throw Error(why(error)); ticket = null; syncSession(null);
    }
    function beginRun() {
        ticket = (async () => {
            await ready(); if (!session) return null;
            try {
                const uid = session.user.id;
                const bytes = crypto.getRandomValues(new Uint8Array(16));
                bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
                const h = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(''), id = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
                await rpc('neon_start_run', { p_run: id }); return { id, uid };
            } catch { return null }
        })();
        return ticket;
    }
    async function unlockTon() {
        const issued = await ticket;
        if (!issued || issued.uid !== session?.user?.id) throw Error('No hay una partida activa para guardar el aspecto.');
        return rpc('neon_claim_ton_suit', { p_run: issued.id });
    }
    async function run(result, heldTicket = ticket) {
        const issued = await heldTicket;
        if (!issued || issued.uid !== session?.user?.id) throw Error('No se pudo sincronizar el inicio de esta partida. No se publicó su resultado.');
        const int = (k) => Math.max(0, Math.floor(Number(result[k]) || 0));
        const params = { p_run: issued.id, p_time: int('time'), p_score: int('score'), p_kills: int('kills'), p_rifts: int('rifts'), p_mode: result.mode };
        const damage = Number.isFinite(result.eternityDamage) ? Math.min(1e8, int('eternityDamage')) : 0;
        const p_stats = Object.fromEntries(['damageDealt','damageTaken','level','shotsFired','skillsUsed','echoKills','eternityDefeatedAt']
            .filter(key => Number.isSafeInteger(result[key]) && result[key] >= 0).map(key => [key,result[key]]));
        try {
            return await rpc('neon_submit_flight', { ...params, p_eternity_damage: damage, p_abandoned: result.abandoned === true, p_won: result.won === true, p_stats });
        } catch (error) {
            // Old deployments can save a normal result, but never reward a retreat at the full rate.
            if (error.code !== 'PGRST202' || result.abandoned === true) throw error;
        }
        if (params.p_time < 1200 || !damage) return { ...await rpc('neon_submit_run', params), historyUnpublished: true };
        try { return { ...await rpc('neon_submit_eternity', { ...params, p_eternity_damage: damage }), historyUnpublished: true }; }
        catch (error) {
            // Old deployments can still credit the standard result; never retry a rejected mark.
            if (error.code !== 'PGRST202') throw error;
            const progress = await rpc('neon_submit_run', params);
            return { ...progress, eternityUnpublished: true, historyUnpublished: true };
        }
    }
    async function open(code, handlers) {
        const db = await need();
        const room = await rpc('neon_crew_connect', { p_code: code || null });
        if (!room?.topic || !room?.code || !Number.isInteger(room.slot) || room.slot < 0 || room.slot > 3 || (room.slot === 0 ? room.role !== 'host' : room.role !== 'guest')) throw Error('El servidor no devolvió una sala válida.');
        const isHost = room.slot === 0, uid = session.user.id;
        const info = () => ({ slot: room.slot, name: state.name, loadout: window.NeonHangar?.loadout?.() || {} });
        const channel = db.channel(room.topic, { config: { private: true, broadcast: { ack: false, self: false }, presence: { key: session.user.id } } });
        let active = false, closed = false, readyOnce = false, lastSend = 0, timer = null, pending = null;
        const departed = new Set();
        let seats = [];
        function lobby() {
            if (!active || closed) return;
            const bySlot = new Map([[room.slot, { ...info(), uid }]]);
            for (const [member, entries] of Object.entries(channel.presenceState())) {
                if (member === uid || departed.has(member)) continue;
                const p = entries.at(-1);
                if (!p || !Number.isInteger(p.slot) || p.slot < 0 || p.slot > 3 || bySlot.has(p.slot)) continue;
                bySlot.set(p.slot, { uid: member, slot: p.slot, name: /^[a-z0-9][a-z0-9_]{2,23}$/i.test(p.name) ? p.name : 'Piloto ' + (p.slot + 1), loadout: p.loadout || {} });
            }
            seats = [...bySlot.values()].sort((a,b) => a.slot - b.slot);
            handlers.lobby({ seats });
        }
        channel.on('presence', { event: 'sync' }, () => {
            for (const member of departed) if (!channel.presenceState()[member]) departed.delete(member);
            lobby();
        });
        channel.on('broadcast', { event: 'leave' }, ({ payload }) => { if (seats.some(s => s.uid === payload?.uid && s.slot === payload.slot)) { departed.add(payload.uid); lobby() } });
        channel.on('broadcast', { event: 'packet' }, ({ payload }) => { if (!closed && payload?.type === (isHost ? 'input' : 'state') && seats.some(s => s.uid === payload.sender && s.slot === payload.slot && (isHost ? s.slot > 0 : s.slot === 0))) handlers.packet(payload) });
        async function dispose() {
            clearInterval(lease);
            await db.removeChannel(channel);
            try { await rpc('neon_crew_leave', { p_code: room.code }) } catch { }
        }
        const lease = isHost ? null : setInterval(() => { if (!closed && active) void rpc('neon_crew_touch', { p_code: room.code }).catch(() => handlers.error()); }, 15000);
        let posting = false;
        function flush() {
            if (!active || closed || !pending || posting) return;
            // Realtime counts delivery to every subscriber, including packets a peer ignores.
            // A small host cadence and event-driven pilot inputs leave room for four seats.
            const wait = (isHost ? 96 : 63) - (performance.now() - lastSend);
            if (wait > 0) { if (!timer) timer = setTimeout(() => { timer = null; flush() }, wait); return }
            const frame = pending; pending = null; lastSend = performance.now(); posting = true;
            void channel.send({ type: 'broadcast', event: 'packet', payload: frame }).then(res => { if (res !== 'ok' && !closed) handlers.error() }).catch(() => { if (!closed) handlers.error() }).finally(() => { posting = false; flush() });
        }
        try {
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(Error('No se pudo conectar al canal de la sala.')), 8500);
                channel.subscribe((status, error) => {
                    if (closed) return;
                    if (status === 'SUBSCRIBED') {
                        active = true;
                        void channel.track(info()).then(track => {
                            if (closed) return;
                            if (track !== 'ok') { if (!readyOnce) { clearTimeout(timeout); reject(Error('No se pudo anunciar el piloto en la sala.')) } else handlers.error(); return }
                            if (!readyOnce) { readyOnce = true; clearTimeout(timeout); resolve() }
                            setTimeout(lobby, 0); flush();
                        }).catch(() => { if (!readyOnce) { clearTimeout(timeout); reject(Error('No se pudo anunciar el piloto en la sala.')) } else handlers.error() });
                    }
                    else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) {
                        active = false;
                        if (!readyOnce) { clearTimeout(timeout); reject(Error(error?.message || 'No se pudo abrir la sala online.')) }
                        else handlers.error();
                    }
                });
            });
        } catch (error) { closed = true; void dispose(); throw error }
        return {
            code: room.code, isHost, slot: room.slot, transport: 'cloud', lobby,
            launch: slots => rpc('neon_crew_launch', { p_code: room.code, p_slots: slots }),
            send(frame, urgent = false) {
                if (closed || frame?.type !== (isHost ? 'state' : 'input')) return;
                if (pending?.st === 'ended' && !urgent) return; pending = { ...frame, sender: uid, slot: room.slot }; flush()
            },
            close() {
                if (closed) return; closed = true; clearTimeout(timer); pending = null;
                if (active) {
                    const send = channel.send({ type: 'broadcast', event: 'leave', payload: { uid, slot: room.slot } });
                    void Promise.race([send, new Promise(r => setTimeout(r, 500))]).catch(() => { }).then(dispose);
                } else void dispose();
            }
        };
    }
    window.NeonCloud = {
        ready, status, beginRun, run, unlockTon, open, signIn, signUp, signOut, requestSupport,
        captureRun: () => { const held = ticket; return result => run(result, held); },
        drawPilot: () => rpc('neon_draw_pilot'), drawPilots: count => rpc('neon_draw_pilots',{ p_count: count }), selectPilot: (seat,id) => rpc('neon_select_pilot',{ p_seat: seat, p_pilot: id }),
        configurePilot: (id,action,slot=null,value=null) => rpc('neon_configure_pilot',{ p_pilot: id, p_action: action, p_slot: slot == null ? null : String(slot), p_value: value }),
        history: () => rpc('neon_run_history'), flightOwner: () => session?.user?.id || null, profile: () => rpc('neon_profile'), setPrimaryWeapon: weapon => rpc('neon_primary_weapon', { p_weapon: weapon }), setAutoSkill: enabled => rpc('neon_auto_skill', { p_enabled: enabled }), buySkillExclusion: slot => rpc('neon_buy_skill_exclusion',{ p_slot: slot }), setSkillExclusion: (slot,skill) => rpc('neon_set_skill_exclusion',{ p_slot: slot, p_skill: skill }), buyTraining: item => rpc('neon_buy_training', { p_item: item }), selectStarter: (slot,id) => rpc('neon_select_starter', { p_slot: slot, p_skill: id }), buySuit: (slot,value) => rpc('neon_suit_buy', { p_slot: slot, p_value: value }), equipSuit: (slot,value) => rpc('neon_suit_equip', { p_slot: slot, p_value: value }), buy: item => rpc('neon_buy', { p_item: item }), equip: skin => rpc('neon_equip', { p_skin: skin }), claim: mission => rpc('neon_claim', { p_mission: mission }), ranking: () => rpc('neon_rankings', {}, false)
    };
})();
