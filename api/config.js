'use strict';
const { config, supportFormId } = require('../server/config.cjs');
module.exports = (req, res) => {
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end() }
    res.setHeader('Cache-Control', 'no-store');

    res.status(200).json({ supabase: config(), lan: false, supportFormId: supportFormId() });
};
