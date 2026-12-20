(() => {
    'use strict';
    const TAU = Math.PI * 2;
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const define = (r, hp, sp, c, xp, d, pt, pattern, unlock, weight) =>
        Object.freeze({ r, hp, sp, c, xp, d, pt, pattern, unlock, weight });
    const catalog = Object.freeze({
        drone: define(12, 3, 70, '#ff678e', 1, 8, 100, 'pursuit', 0, 40),
        runner: define(9, 2, 128, '#ff4fa6', 1, 7, 140, 'pursuit', 20, 22),
        tank: define(19, 16, 43, '#a481ff', 4, 16, 300, 'pursuit', 55, 16),
        shooter: define(13, 6, 58, '#ffbd64', 2, 7, 220, 'shooter', 72, 15),
        splitter: define(15, 8, 66, '#8ced7b', 3, 9, 240, 'pursuit', 110, 14),
        charger: define(14, 12, 70, '#ff7652', 4, 14, 350, 'charge', 155, 16),
        sniper: define(14, 11, 48, '#ffd576', 4, 12, 420, 'sniper', 240, 13),
        leech: define(11, 7, 108, '#6eeed9', 3, 10, 290, 'weave', 340, 16),
        warden: define(22, 32, 51, '#63abff', 7, 17, 570, 'burst', 470, 12),
        herald: define(29, 82, 61, '#ff72bc', 15, 22, 1250, 'minibossBurst', Infinity, 0),
        reaver: define(25, 68, 87, '#ff9258', 13, 24, 1100, 'minibossCharge', Infinity, 0),
        oracle: define(25, 63, 56, '#aff5ff', 13, 22, 1100, 'minibossSnipe', Infinity, 0)
    });

    // Growth applies only outside special arenas. Both the burst rate and the live cap
    // ramp up; caps bound contact checks and cooperative snapshots.
    function wavePlan(wave, playerCount = 1) {
        const stage = Math.max(0, wave - 1);
        const interval = .22 + .58 * Math.exp(-stage * .21);
        const pack = 1 + 3.5 * (1 - Math.exp(-stage / 9));
        const cap = Math.floor(48 + 90 * (1 - Math.exp(-stage / 10))) + (clamp(playerCount, 1, 4) - 1) * 6;
        return { interval, pack, cap };
    }

    function choose(time, wave, random = Math.random) {
        const choices = Object.entries(catalog).filter(([, e]) => e.weight > 0 && time >= e.unlock);
        if (!choices.length) return 'drone';
        const late = clamp((wave - 1) / 16, 0, 1);
        const weight = (type, e) => e.weight * (type === 'drone' ? 1 - late * .65 : 1);
        let cursor = clamp(Number(random()) || 0, 0, 1) * choices.reduce((sum, [type, e]) => sum + weight(type, e), 0);
        for (const [type, e] of choices) {
            cursor -= weight(type, e);
            if (cursor < 0) return type;
        }
        return choices.at(-1)[0];
    }

    function stats(type, wave, time, playerCount = 1) {
        const base = Object.hasOwn(catalog, type) ? catalog[type] : catalog.drone;
        const age = Math.max(0, time), stage = Math.max(0, wave - 1);
        const healthScale = Math.min(15, 1 + .16 * stage + age / 530);
        const damageScale = Math.min(3.2, 1 + .041 * stage + age / 3500);
        const speedScale = Math.min(1.48, 1 + .016 * stage + age / 28000);
        const hp = base.hp * healthScale * (playerCount > 1 ? 1.18 : 1);
        const xp = Math.round(base.xp * Math.min(6, 1 + age / 490));
        return { ...base, hp, max: hp, xp, sp: base.sp * speedScale, d: base.d * damageScale };
    }

    function steer(e, { dx, dy, d, dt }, emit = () => {}) {
        const type = e.pattern ?? (Object.hasOwn(catalog, e.t) ? catalog[e.t].pattern : 'pursuit');
        const ux = dx / (d || 1), uy = dy / (d || 1), a = Math.atan2(dy, dx);
        const line = (aa, speed, r, damage, color = e.c) => emit({
            x: e.x, y: e.y, vx: Math.cos(aa) * speed, vy: Math.sin(aa) * speed,
            r, damage, color, life: 3, art: type
        });
        const orbit = (ideal, pace, strafe) => {
            const direction = d < ideal - 40 ? -1 : d > ideal + 35 ? 1 : 0;
            const side = Math.sin((e.ph || 0) * .68) < 0 ? -1 : 1;
            return { ux: direction * ux - side * uy * strafe, uy: direction * uy + side * ux * strafe, pace, contact: false };
        };
        e.atk = (e.atk || 0) - dt;
        if (type === 'charge' || type === 'minibossCharge') {
            const elite = type === 'minibossCharge';
            if (e.wind > 0) {
                e.wind -= dt;
                if (e.wind <= 0) { e.burst = elite ? .46 : .34; e.a = e.guideAngle }
                return { ux, uy, pace: 0, contact: true };
            }
            if (e.burst > 0) {
                e.burst -= dt;
                return { ux: Math.cos(e.a), uy: Math.sin(e.a), pace: elite ? 3.4 : 3.1, contact: true };
            }
            if (e.atk <= 0 && d < 380) { e.atk = elite ? 3.1 : 4.1; e.wind = .53; e.guideAngle = a }
            return { ux, uy, pace: e.wind > 0 ? 0 : 1, contact: true };
        }
        if (type === 'sniper' || type === 'minibossSnipe') {
            const elite = type === 'minibossSnipe';
            if (e.wind > 0) {
                e.wind -= dt;
                if (e.wind <= 0) {
                    const aim = e.guideAngle;
                    line(aim, 470, 5, e.d * .9);
                    if (elite) for (const spread of [-.15, .15]) line(aim + spread, 410, 4, e.d * .7);
                }
                return { ux, uy, pace: 0, contact: false };
            }
            if (e.atk <= 0 && d < 660) { e.atk = elite ? 2.45 : 3.4; e.wind = .72; e.guideAngle = a }
            return orbit(380, e.wind > 0 ? 0 : .9, .35);
        }
        if (type === 'shooter' || type === 'burst' || type === 'minibossBurst') {
            const elite = type === 'minibossBurst', burst = type === 'burst';
            const count = elite ? 7 : burst ? 3 : 1;
            if (e.atk <= 0 && d < 550) {
                for (let k = 0; k < count; k++) line(a + (k - (count - 1) / 2) * (elite ? .21 : .17), elite ? 290 : burst ? 250 : 230, elite ? 5 : 4, e.d * (elite ? .65 : .8));
                e.atk = elite ? 2.55 : burst ? 2.8 : 1.8;
            }
            return orbit(elite ? 240 : burst ? 200 : 270, 1, .45);
        }
        if (type === 'weave') {
            const side = Math.sin((e.ph || 0) * 5.2) * (d > 180 ? .75 : .3);
            return { ux: ux - uy * side, uy: uy + ux * side, pace: 1, contact: true };
        }
        return { ux, uy, pace: 1, contact: true };
    }

    const finalStart = 20 * 60, vulnerableAt = 40 * 60, exposedHealth = 4_500_000, exposedDamageFactor = 100;
    function finalHealth(level, crew = 1) {
        return Math.round((6200 + Math.min(Math.max(1, level), 55) * 175) * (crew > 1 ? 1.65 : 1));
    }
    const PHASES = Object.freeze([
        { index: 0, name: 'EL UMBRAL', shotInterval: 2.1, summonInterval: 36, projectileSpeed: 175, projectileDamage: 18, contactDamage: 26, summons: 1, leapInterval: 11, leapWarn: 1.35, leapRadius: 128, leapDamage: 34 },
        { index: 1, name: 'REFLEJO PARTIDO', shotInterval: 1.75, summonInterval: 26, projectileSpeed: 196, projectileDamage: 22, contactDamage: 31, summons: 1, leapInterval: 9.4, leapWarn: 1.25, leapRadius: 140, leapDamage: 39 },
        { index: 2, name: 'CONVERGENCIA', shotInterval: 1.5, summonInterval: 21, projectileSpeed: 220, projectileDamage: 26, contactDamage: 36, summons: 2, leapInterval: 8, leapWarn: 1.18, leapRadius: 152, leapDamage: 44 },
        { index: 3, name: 'ÚLTIMO HORIZONTE', shotInterval: 1.3, summonInterval: 16, projectileSpeed: 236, projectileDamage: 30, contactDamage: 41, summons: 2, leapInterval: 6.8, leapWarn: 1.1, leapRadius: 162, leapDamage: 49 }
    ].map(Object.freeze));
    function finalPhase(hpFraction) { return PHASES[hpFraction <= .25 ? 3 : hpFraction <= .5 ? 2 : hpFraction <= .75 ? 1 : 0] }
    // Fury keeps climbing after the core opens, with safe limits on attack speed.
    function finalRage(elapsed) {
        const t = Math.max(0, Number(elapsed) || 0);
        const base = PHASES[Math.min(3, Math.floor(t / 52))];
        const rage = 1 - Math.exp(-t / 1350);
        return { ...base, rage, damageScale: 1 + .85 * rage,
            shotInterval: base.shotInterval * (1 - .28 * rage),
            specialInterval: (5 - base.index * .55) * (1 - .24 * rage),
            speedScale: 1 + .29 * rage, warningScale: 1 - .13 * rage };
    }
    function summonTypes(phaseIndex, serial) {
        const roster = ['herald', 'reaver', 'oracle'];
        const phase = PHASES[clamp(Math.trunc(phaseIndex) || 0, 0, 3)];
        return Array.from({ length: phase.summons }, (_, i) => roster[((Math.trunc(serial) || 0) + i + 3) % 3] || roster[i]);
    }

    const echoBroods = Object.freeze({
        matriarch: Object.freeze({ name: 'MATRIZ DEL ECO', body: 'herald', minion: 'runner', count: 4, cadence: 9, color: '#78ffad' }),
        forge: Object.freeze({ name: 'FORJADOR DEL VACÍO', body: 'oracle', minion: 'shooter', count: 3, cadence: 11, color: '#ffc16e' })
    });
    function echoPressure(elapsed, crew = 1) {
        const t = Math.max(0, Number(elapsed) || 0);
        const extra = [720, 1260, 1560, 1920].filter(threshold => t >= threshold).length;
        const cap = 1 + Number(t >= 52) + Number(t >= 104) + Number(t >= 180) + Number(crew > 1 && t >= 240) + extra;
        const longRage = 1 - Math.exp(-Math.max(0, t - 600) / 800);
        return { interval: 5 + 24 * Math.exp(-t / 105) - 2.1 * longRage, cap, minionCap: Math.min(24, 9 + Math.max(0, crew - 1) * 3 + extra) };
    }
    function echoType(elapsed, serial) {
        const n = Math.max(0, Math.trunc(serial) || 0);
        if (elapsed >= 40 && n % 6 === 1) return 'matriarch';
        if (elapsed >= 85 && n % 6 === 4) return 'forge';
        return ['herald', 'reaver', 'oracle'][n % 3];
    }

    // Sprite rows: 0 is transparent; 1 shadow, 2 shell, 3 face/light, 4 outline.
    const sprites = {
        drone: ['000111000','001222100','012232210','122333221','123242321','122333221','012222210','010111010','100000001'],
        runner: ['00001000','00012100','00123210','01233321','12334210','01222100','00121000','01011000','10000000'],
        tank: ['00111011100','01222122210','11222222211','12223332221','12233433221','12344444321','12233433221','12223332221','11222222211','01221112210','01110001110'],
        shooter: ['010000010','121111121','122232221','012333210','001343100','012333210','122232221','121111121','010000010'],
        splitter: ['100010001','210121012','221232122','122343221','012333210','123242321','122333221','211212112','100111001'],
        charger: ['10000000001','12100000121','12310101321','01221212210','00123232100','01134443110','12233433221','01222222210','00111011100'],
        sniper: ['000010000','000121000','000131000','000121000','010121010','121232121','123343321','012333210','001121100','010000010','100000001'],
        leech: ['100000000','210010000','321121000','123232100','012343210','001232321','000121232','000011123','000000012','000000001'],
        warden: ['01000000010','12111111121','12322222321','12323332321','12423432421','12323332321','12322222321','12122322121','01123232110','00011111000','00110001100'],
        herald: ['00010001000','00121012100','01232123210','12323232321','12333233321','12233433221','01234343210','12333433321','12123232121','01221212210','10001010001'],
        reaver: ['10010001001','12121012121','13232123231','01323232310','01233433210','12334443321','12333433321','01223232210','00122222100','01101110110','10000000001'],
        oracle: ['00000100000','00001210000','00012321000','00123332100','01233433210','12334443321','01233433210','00123332100','00012321000','00001210000','00000100000'],
        eternity: ['000100000001000','001210000012100','012321010123210','123232121232321','123233232332321','012333343333210','123334444433321','123344343443321','123334444433321','012333343333210','001233232332100','001232121232100','012321010123210','121210000012121','100100000001001']
    };
    function draw(ctx, e, time = 0, options = {}) {
        const key = Object.hasOwn(sprites, e.t) ? e.t : 'drone';
        const rows = sprites[key], unit = e.r < 11 ? 2 : e.r < 19 ? 3 : e.r < 35 ? 5 : 7;
        const c = e.c || catalog[key]?.c || '#d994ff';
        const pal = ['', '#252041', c, options.flash ? '#ffffff' : '#ffe9f7', '#101226'];
        const rowWidth = rows[0].length, x = Math.round(e.x), y = Math.round(e.y);
        if (e.wind > 0 && Number.isFinite(e.guideAngle)) {
            const length = ['sniper', 'oracle'].includes(key) ? 670 : 245;
            const attacks = globalThis.window?.NeonCombatArt;
            if (attacks) attacks.drawAim(ctx, { ...e, x, y, c }, length, time);
            else {
                ctx.save(); ctx.strokeStyle = c; ctx.globalAlpha = .35 + .35 * Math.abs(Math.sin(time * 16));
                ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(x, y);
                ctx.lineTo(x + Math.cos(e.guideAngle) * length, y + Math.sin(e.guideAngle) * length); ctx.stroke(); ctx.restore();
            }
        }
        const bob = options.bob ?? Math.round(Math.sin(time * 9 + (e.ph || 0)) * 1.5);
        const hd = globalThis.window?.NeonSpriteArt;
        const modern = key === 'eternity'
            ? hd?.drawBoss(ctx, 'eternity', x, y, e.r * 2.98, { ...options, bob })
            : hd?.drawMob(ctx, key, x, y, Math.max(28, e.r * 2.8), { ...options, bob });
        if (!modern) for (let row = 0; row < rows.length; row++) for (let col = 0; col < rowWidth; col++) {
            const swatch = Number(rows[row][col]); if (!swatch) continue;
            const px = options.flip ? rowWidth - 1 - col : col;
            ctx.fillStyle = pal[options.flash && swatch === 2 ? 3 : swatch];
            ctx.fillRect(Math.round(x + (px - rowWidth / 2) * unit), Math.round(y + (row - rows.length / 2) * unit + bob), unit, unit);
        }
        if (key === 'eternity') {
            const px = x + Math.round(Math.cos(time * 1.9) * (e.r + 13));
            const py = y + Math.round(Math.sin(time * 1.9) * (e.r + 7));
            ctx.fillStyle = '#e0b0ff'; ctx.fillRect(px - 4, py - 4, 8, 8);
        }
    }

    const api = Object.freeze({ catalog, choose, stats, steer, wavePlan, draw, finalStart, vulnerableAt, exposedHealth, exposedDamageFactor, finalHealth, finalPhase, finalRage, summonTypes, echoBroods, echoPressure, echoType });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonEnemies = api;
})();
