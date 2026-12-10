'use strict';
function config(env = process.env) {
    const url = (env.SUPABASE_URL || '').trim(), key = (env.SUPABASE_PUBLISHABLE_KEY || '').trim();
    try { const u = new URL(url); if (u.protocol !== 'https:' || u.port || u.username || u.password || u.pathname !== '/' || u.search || u.hash || !/(^|\.)supabase\.co$/.test(u.hostname)) return null } catch { return null }
    if (!key.startsWith('sb_publishable_')) {
        try { const claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')); if (claims.role !== 'anon') return null } catch { return null }
    }
    return { url, key };
}
function supportFormId(env = process.env) {
    const id = (env.NEON_SUPPORT_FORM_ID || '').trim();
    return /^[a-zA-Z0-9]{6,24}$/.test(id) ? id : '';
}
module.exports = { config, supportFormId };
