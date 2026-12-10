/* Cliente de salas para NEON SURVIVOR: eventos del servidor y entradas HTTP. */
(() => {
    'use strict';
    async function open(code, handlers) {
        let response;
        try { response = await fetch(code ? '/api/rooms/' + encodeURIComponent(code) + '/join' : '/api/rooms', { method: 'POST', cache: 'no-store' }) }
        catch { throw Error('No se pudo conectar al servidor de salas.') }
        if (!response.ok) { let detail; try { detail = await response.json() } catch { } throw Error(detail?.error || 'Abre el juego desde el servidor local de NEON SURVIVOR.') }
        const room = await response.json();
        if (!room.token || !room.code) throw Error('El servidor no devolvió una sala válida.');
        const endpoint = '/api/rooms/' + room.code + '/' + room.token;
        const stream = new EventSource(endpoint + '/events');
        let dead = false, posting = false, pending = null;
        stream.addEventListener('lobby', e => handlers.lobby(JSON.parse(e.data)));
        stream.addEventListener('packet', e => handlers.packet(JSON.parse(e.data)));
        stream.onerror = () => { if (!dead) handlers.error() };
        async function transmit() {
            if (posting || !pending || dead) return;
            posting = true; const next = pending; pending = null;
            try { const res = await fetch(endpoint + '/packet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next), cache: 'no-store' }); if (!res.ok && !dead) handlers.error() }
            catch { if (!dead) handlers.error() }
            finally { posting = false; if (pending && !dead) void transmit() }
        }
        return {
            code: room.code, isHost: room.role === 'host', transport: 'lan',
            send(packet, urgent = false) { if (!dead) { if (pending?.st === 'ended' && !urgent) return; pending = packet; void transmit() } },
            close() { if (dead) return; dead = true; pending = null; stream.close(); void fetch(endpoint, { method: 'DELETE', keepalive: true }).catch(() => { }) }
        };
    }
    window.NeonNet = { open };
})();
