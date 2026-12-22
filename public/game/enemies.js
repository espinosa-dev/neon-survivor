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
        pincher: define(10, 4, 100, '#fa92ff', 2, 9, 180, 'pincher', 97, 8),
        charger: define(14, 12, 70, '#ff7652', 4, 14, 350, 'charge', 155, 16),
        medic: define(14, 8, 74, '#78ffad', 4, 0, 420, 'medic', 216, 6),
        sniper: define(14, 11, 48, '#ffd576', 4, 12, 420, 'sniper', 240, 13),
        leech: define(11, 7, 108, '#6eeed9', 3, 10, 290, 'weave', 340, 16),
        warden: define(22, 32, 51, '#63abff', 7, 17, 570, 'burst', 470, 12),
        bomber: define(17, 13, 61, '#ff9a42', 4, 14, 405, 'bomber', 272, 9),
        venom: define(14, 10, 67, '#b8f957', 4, 7, 430, 'venom', 380, 8),
        seeker: define(12, 10, 62, '#83f2fb', 3, 10, 445, 'seeker', 455, 8),
        miner: define(18, 19, 51, '#ffcf73', 5, 15, 500, 'miner', 540, 7),
        arc: define(15, 15, 77, '#aca8ff', 5, 10, 530, 'arc', 640, 7),
        harrier: define(13, 13, 102, '#fc83ad', 5, 12, 550, 'harrier', 740, 7),
        pulse: define(19, 22, 62, '#ff7291', 6, 12, 640, 'pulse', 840, 6),
        projector: define(18, 15, 54, '#83cbff', 5, 0, 510, 'projector', 303, 6),
        sweeper: define(15, 12, 88, '#ff997c', 4, 9, 505, 'sweeper', 510, 6),
        twister: define(13, 14, 80, '#eabaff', 5, 11, 565, 'twister', 690, 6),
        herald: define(29, 82, 61, '#ff72bc', 15, 22, 1250, 'minibossBurst', Infinity, 0),
        reaver: define(25, 68, 87, '#ff9258', 13, 24, 1100, 'minibossCharge', Infinity, 0),
        oracle: define(25, 63, 56, '#aff5ff', 13, 22, 1100, 'minibossSnipe', Infinity, 0),
        sentinel_echo: define(29,100,65,'#ffd27c',19,28,1800,'pursuit',Infinity,0),
        venom_echo: define(29,100,65,'#b8f957',19,28,1800,'pursuit',Infinity,0),
        rift_echo: define(29,100,65,'#ad9cff',19,28,1800,'pursuit',Infinity,0),
        scythe_echo: define(29,100,65,'#ff739f',19,28,1800,'pursuit',Infinity,0),
        gravity_echo: define(29,100,65,'#7be1ff',19,28,1800,'pursuit',Infinity,0)
    });

    const WAVE_FREQUENCY_MULTIPLIER = 1.75, WAVE_ACTIVE_MULTIPLIER = 1.20, WAVE_CAP_FACTOR = 4;
    function isReinforcementBatch(batch) {
        return Math.floor(batch/WAVE_FREQUENCY_MULTIPLIER) === Math.floor((batch-1)/WAVE_FREQUENCY_MULTIPLIER);
    }
    const crewSize = count => clamp(Math.floor(Number(count) || 1), 1, 4);
    // Each connected seat adds the same share of the wave budget; individual
    // normal enemies keep solo health, speed and damage.
    function wavePlan(wave, playerCount = 1) {
        const stage = Math.max(0, wave - 1), crew = crewSize(playerCount);
        // Keep the 1.75× reinforcement pace. Only the live cap is quadrupled,
        // starting from the previous cap's already-rounded per-pilot value.
        const interval = (.22 + .58 * Math.exp(-stage * .21)) / WAVE_FREQUENCY_MULTIPLIER;
        const unitPack = 1 + 3.5 * (1 - Math.exp(-stage / 9));
        const cap = Math.floor(Math.floor(48 + 90 * (1 - Math.exp(-stage / 10))) * WAVE_ACTIVE_MULTIPLIER) * crew * WAVE_CAP_FACTOR;
        return { interval, pack: unitPack * crew, unitPack, cap, crew };
    }

    // Spatial partition + bounded sampling in saturated cells. Every sparse
    // pair is still checked once; a pile at one coordinate cannot become O(n²).
    function separateCrowd(enemies, resolve) {
        const size = 64, denseLimit = 12, buckets = new Map(), cells = [];
        let largest = 0;
        for (const e of enemies) {
            if (!(e.hp > 0) || e.leap) continue;
            const x = Math.floor(e.x / size), y = Math.floor(e.y / size);
            const key = x + ':' + y, cell = buckets.get(key) || [];
            const entry = { e, x, y, index:cells.length, moved:false };
            cell.push(entry); buckets.set(key,cell);
            cells.push(entry); largest = Math.max(largest,e.r);
        }
        for (const a of cells) {
            const {e,x,y,index}=a, reach=Math.ceil((e.r+largest)/size), sourceDense=buckets.get(x+':'+y).length>denseLimit;
            // Shift the dense sample as enemies advance; all entries get a turn
            // without a separate scheduler or mutating the visual snapshots.
            const rotation = index + Math.floor((e.ph || 0) * 157);
            for (let yy=y-reach; yy<=y+reach; yy++) for (let xx=x-reach; xx<=x+reach; xx++) {
                const neighbors=buckets.get(xx+':'+yy);
                if (!neighbors) continue;
                const count=neighbors.length, dense=count>denseLimit;
                const offset=dense?((rotation % count)+count)%count:0;
                for(let j=0,limit=dense?denseLimit:count;j<limit;j++) {
                    const b=neighbors[dense?(offset+Math.floor(j*count/denseLimit))%count:j], f=b.e;
                    if ((dense || sourceDense ? b===a : b.index<=index) || (e.echo && f.echo)) continue;
                    const dx=e.x-f.x,dy=e.y-f.y,r=e.r+f.r,d2=dx*dx+dy*dy;
                    if (d2>=r*r) continue;
                    const d=Math.sqrt(d2), push=(r-d)*.5;
                    const ox=d ? dx/d*push : push, oy=d ? dy/d*push : 0;
                    e.x+=ox;e.y+=oy;f.x-=ox;f.y-=oy;a.moved=b.moved=true;
                }
            }
        }
        if(resolve)for(const {e,moved} of cells)if(moved)resolve(e);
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

    function stats(type, wave, time) {
        const base = Object.hasOwn(catalog, type) ? catalog[type] : catalog.drone;
        const age = Math.max(0, time), stage = Math.max(0, wave - 1);
        const healthScale = Math.min(15, 1 + .16 * stage + age / 530);
        const damageScale = Math.min(3.2, 1 + .041 * stage + age / 3500);
        const speedScale = Math.min(1.48, 1 + .016 * stage + age / 28000);
        const hp = base.hp * healthScale;
        const xp = Math.round(base.xp * Math.min(6, 1 + age / 490));
        return { ...base, hp, max: hp, xp, sp: base.sp * speedScale, d: base.d * damageScale };
    }

    const VENOM = Object.freeze({ seconds: 3, damagePerSecond: 2, color: '#b8f957', label: 'VENENO' });
    const volley = Object.freeze({
        venom: { distance: 420, ideal: 280, wind: .63, interval: 3.8, strafe: .45, aim: 410 },
        seeker: { distance: 480, ideal: 320, wind: .56, interval: 4.5, strafe: .35, aim: 300 },
        bomber: { distance: 340, ideal: 250, wind: .8, interval: 4.9, strafe: .31, radius: 61 },
        miner: { distance: 485, ideal: 275, wind: .7, interval: 6.7, strafe: .64, radius: 67 },
        arc: { distance: 515, ideal: 310, wind: .52, interval: 4.3, strafe: .72, aim: 365 },
        pulse: { distance: 275, ideal: 200, wind: .73, interval: 5.2, strafe: .38, radius: 82 }
    });
    const supportRules = Object.freeze({
        medic: Object.freeze({ rate: .30, maxTotal: .55, range: 235, windup: .78, cooldown: 4.8, color: '#78ffad', kind: 'heal' }),
        projector: Object.freeze({ rate: .32, maxTotal: .62, range: 250, windup: .92, cooldown: 5.3, duration: 4, color: '#83cbff', kind: 'shield' })
    });
    const castTarget = new WeakMap(), reservations = new WeakMap();
    const eligible = (t, e, spec) => t !== e && t.hp > 0 && t.max > 0 && !t.echo && !t.brood && !t.final &&
        !Object.hasOwn(supportRules,t.t) && (catalog[t.t]?.weight ?? 0) > 0 &&
        (t.x-e.x)**2 + (t.y-e.y)**2 <= spec.range**2;
    function tickSupport(e, crowd, dt, onCast = () => {}) {
        if (e.enemyShield > 0) {
            e.shieldLeft = Math.max(0, (e.shieldLeft || 0) - dt);
            if (!e.shieldLeft) { delete e.enemyShield; delete e.shieldLeft; }
        }
        const spec = supportRules[e.t];
        if (!spec || e.hp <= 0) return;
        const isHeal=spec.kind==='heal', spent=isHeal?'healedByEnemy':'shieldedByEnemy';
        if (e.supportMark) {
            const t=castTarget.get(e);
            const clear = () => {
                if(t && reservations.get(t)?.[spec.kind] === e) delete reservations.get(t)[spec.kind];
                delete e.supportMark; castTarget.delete(e);
            };
            // Saved snapshots contain the telegraph, not object references. Replay
            // safely cancels an in-flight cast and lets the supporter target again.
            if (!t || !eligible(t,e,spec)) { clear(); e.supportWait=.7; return; }
            e.supportMark.x=t.x; e.supportMark.y=t.y; e.supportMark.r=t.r; e.supportMark.left-=dt;
            if (e.supportMark.left > 0) return;
            clear(); e.supportWait=spec.cooldown;
            if (!crowd.includes(t) || (!isHeal && t.enemyShield > 0)) return;
            const budget=Math.max(0,t.max*spec.maxTotal-(t[spent]||0));
            const delta=Math.min(Math.max(1,t.max*spec.rate), budget, isHeal ? t.max-t.hp : Infinity);
            if (!(delta>.1)) return;
            t[spent]=(t[spent]||0)+delta;
            if (isHeal) t.hp=Math.min(t.max,t.hp+delta);
            else { t.enemyShield=delta; t.shieldLeft=spec.duration; }
            onCast(t,spec.kind,spec.color,delta);
            return;
        }
        e.supportWait=(e.supportWait ?? .6)-dt;
        if (e.supportWait>0) return;
        e.supportWait=.28;
        let pick=null, best=-Infinity;
        for(const t of crowd) {
            if(!eligible(t,e,spec)||t.max*spec.maxTotal-(t[spent]||0)<.1) continue;
            const claimed=reservations.get(t)?.[spec.kind];
            if (claimed?.hp>0 && claimed.supportMark && crowd.includes(claimed)) continue;
            const ratio=t.hp/t.max;
            if (isHeal ? ratio>.83 : t.enemyShield>0) continue;
            const distance=Math.hypot(t.x-e.x,t.y-e.y);
            const merit=isHeal?(1-ratio)*150-distance*.20:Math.min(t.max,100)*.36-distance*.21;
            if(merit>best){best=merit;pick=t;}
        }
        if(!pick) return;
        let handoff=reservations.get(pick);
        if(!handoff){handoff={};reservations.set(pick,handoff);}
        handoff[spec.kind]=e; castTarget.set(e,pick);
        e.supportMark={x:pick.x,y:pick.y,r:pick.r,left:spec.windup,total:spec.windup,kind:spec.kind};
    }
    function absorbShield(e, amount) {
        const shield=e.shieldLeft>0?e.enemyShield||0:0;
        if (!(shield>0)) return { damage:amount, absorbed:0 };
        const absorbed=Math.min(shield, amount);
        e.enemyShield-=absorbed;
        if (e.enemyShield<=1e-8) { delete e.enemyShield; delete e.shieldLeft; }
        return { damage:amount-absorbed, absorbed };
    }
    function drawSupport(c,e,t) {
        const w=e.supportMark;
        if (w?.left>0) {
            const hue=supportRules[e.t]?.color || e.c, progress=1-clamp(w.left/w.total,0,1);
            c.save(); c.strokeStyle=hue; c.fillStyle=hue; c.lineWidth=1+2*progress;
            c.globalAlpha=.72+.23*Math.sin(t*16); c.setLineDash(w.kind==='heal'?[3,5]:[9,5]);
            c.beginPath(); c.moveTo(e.x,e.y); c.lineTo(w.x,w.y); c.stroke();
            c.beginPath(); c.arc(w.x,w.y,w.r+11-4*progress,0,TAU); c.stroke(); c.setLineDash([]);
            const x=Math.round(w.x), y=Math.round(w.y-w.r-14);
            if(w.kind==='heal'){c.fillRect(x-4,y-1,9,3); c.fillRect(x-1,y-4,3,9);}
            else {c.strokeRect(x-4,y-4,8,7); c.fillRect(x-2,y+2,4,3);}
            c.restore();
        }
        if (e.enemyShield>0 && e.shieldLeft>0) {
            c.save(); c.strokeStyle='#83cbff';c.fillStyle='#83cbff';c.lineWidth=2;
            c.globalAlpha=Math.min(.91,e.shieldLeft*1.6); c.beginPath();
            const r=e.r+6, yaw=t*.46;
            for(let i=0;i<6;i++) {
                const a=yaw+i*TAU/6, x=e.x+r*Math.cos(a), y=e.y+r*Math.sin(a);
                if(i)c.lineTo(x,y); else c.moveTo(x,y);
            }
            c.closePath(); c.stroke();
            c.globalAlpha*=.13;c.fill();c.restore();
        }
    }
    function steer(e, { dx, dy, d, dt }, emit = () => {}) {
        const type = e.pattern ?? (Object.hasOwn(catalog, e.t) ? catalog[e.t].pattern : 'pursuit');
        const ux = dx / (d || 1), uy = dy / (d || 1), a = Math.atan2(dy, dx);
        const line = (aa, speed, r, damage, color = e.c, extra = {}) => emit({
            x: e.x, y: e.y, vx: Math.cos(aa) * speed, vy: Math.sin(aa) * speed,
            r, damage, color, life: 3, art: type, ...extra
        });
        const orbit = (ideal, pace, strafe) => {
            const direction = d < ideal - 40 ? -1 : d > ideal + 35 ? 1 : 0;
            const side = Math.sin((e.ph || 0) * .68) < 0 ? -1 : 1;
            return { ux: direction * ux - side * uy * strafe, uy: direction * uy + side * ux * strafe, pace, contact: false };
        };
        e.atk = (e.atk || 0) - dt;
        if (type === 'pincher') {
            const side = Math.sin((e.ph || 0) * .55) < 0 ? -1 : 1;
            const flank = d > 70 ? .85 : .2;
            return { ux: ux * .68 - side * uy * flank, uy: uy * .68 + side * ux * flank, pace: 1.12, contact: true };
        }
        if (type === 'harrier') {
            // Alternates a committed side pass with a readable powered retreat.
            if (e.wind > 0) {
                e.wind -= dt;
                if (e.wind <= 0) e.burst = .54;
                return { ux, uy, pace: 0, contact: false };
            }
            if (e.burst > 0) {
                e.burst -= dt;
                if (e.burst <= 0) {
                    const tail = e.guideAngle + Math.PI;
                    for (const spread of [-.24, .24]) line(tail + spread, 165, 6, e.d * .62, '#ff83aa', { life: 1.9 });
                }
                return { ux: Math.cos(e.guideAngle), uy: Math.sin(e.guideAngle), pace: 2.25, contact: true };
            }
            if (e.atk <= 0 && d < 380) { e.wind = .55; e.guideAngle = a + (Math.sin((e.ph || 0) * 2) < 0 ? -.38 : .38); e.atk = 5.8; }
            return orbit(245, e.wind > 0 ? 0 : 1.1, .95);
        }
        if (Object.hasOwn(supportRules,type))
            return orbit(245,e.supportMark?.left>0?.12:.9,.43);
        if (type==='sweeper' || type==='twister') {
            if (e.wind>0) {
                if ((e.wind-=dt)<=0) {
                    const aim=e.guideAngle;
                    if(type==='sweeper') {
                        for(let i=0;i<7;i++) line(aim+.25+i*TAU/7,198,5,e.d*.72,e.c,{curve:.53,life:2.7});
                    } else {
                        const side=(e.serial=(e.serial||0)+1)%2?-1:1;
                        for(const spread of [-.25,0,.25]) line(aim+spread-side*.29,235,5,e.d*.8,e.c,{curve:side*.86,life:2.05});
                    }
                }
                return orbit(250,.12,.48);
            }
            if(e.atk<=0 && d<(type==='sweeper'?365:465)) {
                e.atk=type==='sweeper'?4.65:3.85;e.wind=type==='sweeper'?.66:.54;e.guideAngle=a;
            }
            return orbit(type==='sweeper'?210:308,e.wind>0?0:1.04,.71);
        }
        const move = Object.hasOwn(volley, type) ? volley[type] : null;
        if (move) {
            if (e.wind > 0) {
                e.wind -= dt;
                if (e.wind <= 0) {
                    const aim = e.guideAngle, mark = e.targetMark;
                    if (type === 'venom') for (const spread of [-.15, 0, .15])
                        line(aim + spread, 225, 6, e.d * .57, VENOM.color, { status: VENOM });
                    if (type === 'seeker') line(aim, 205, 7, e.d * .76, '#83f2fb', { turn: 1.32, life: 3.2 });
                    if (type === 'arc') {
                        const side = Math.sin((e.ph || 0) * .73) < 0 ? -1 : 1;
                        e.arcBurst = { left: 3, cooldown: .12, angle: aim, side };
                        line(aim - side * .47, 272, 5, e.d * .69);
                    }
                    if (type === 'pulse') for (let k = 0; k < 8; k++)
                        line(aim + (k + .5) * TAU / 8, 205, 5, e.d * .7, '#ff7291');
                    if ((type === 'miner' || type === 'bomber') && mark) emit({
                        x: mark.x, y: mark.y, vx: 0, vy: 0, r: 6, area: move.radius,
                        mine: type === 'miner', flashArea: type === 'bomber',
                        arm: type === 'miner' ? .85 : 0, life: type === 'miner' ? 5.8 : .24,
                        damage: e.d * .9, color: e.c, art: type
                    });
                    e.targetMark = null;
                }
                return { ux, uy, pace: 0, contact: false };
            }
            if (e.arcBurst) {
                const b = e.arcBurst;
                if ((b.cooldown -= dt) <= 0) {
                    line(b.angle + b.side * (.47 - (b.left - 1) * .31), 272, 5, e.d * .69);
                    if (--b.left <= 0) e.arcBurst = null;
                    else b.cooldown += .12;
                }
            }
            if (e.atk <= 0 && d < move.distance) {
                e.atk = move.interval; e.wind = move.wind; e.guideAngle = a;
                e.targetMark = type === 'bomber' ? { x: e.x + dx, y: e.y + dy } :
                    type === 'miner' ? { x: e.x + dx * .72, y: e.y + dy * .72 } : null;
            }
            return orbit(move.ideal, e.wind > 0 ? 0 : .96, move.strafe);
        }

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

    function stepShot(b, target, dt) {
        if (b.curve) {
            const turn=b.curve*dt, vx=b.vx;
            b.vx=vx*Math.cos(turn)-b.vy*Math.sin(turn); b.vy=vx*Math.sin(turn)+b.vy*Math.cos(turn);
        }
        if (b.turn && target) {
            const speed = Math.hypot(b.vx, b.vy), current = Math.atan2(b.vy, b.vx);
            const aim = Math.atan2(target.y - b.y, target.x - b.x) - current;
            const course = current + clamp(Math.atan2(Math.sin(aim), Math.cos(aim)), -b.turn * dt, b.turn * dt);
            b.vx = Math.cos(course) * speed; b.vy = Math.sin(course) * speed;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.arm > 0) b.arm = Math.max(0, b.arm - dt);
    }
    function shotRadius(b) { return b.arm > 0 ? 0 : b.area || b.r; }
    function drawShotField(c, b, t) {
        if (!b.area) return;
        c.save(); c.strokeStyle = b.color; c.fillStyle = b.color;
        c.globalAlpha = b.flashArea ? .22 : b.detonate ? .27 : .08;
        c.beginPath(); c.arc(b.x, b.y, b.area, 0, TAU); c.fill();
        c.globalAlpha = b.flashArea ? .82 : b.detonate ? .92 : .42 + Math.sin(t * (b.arm > 0 ? 10 : 5)) * .13;
        c.lineWidth = b.flashArea || b.detonate ? 3 : 1.5;
        if (b.arm > 0 || !b.flashArea && !b.detonate) c.setLineDash([6, 7]);
        c.stroke(); c.restore();
    }

    const finalStart = 20 * 60, vulnerableAt = 40 * 60, exposedHealth = 4_500_000, exposedDamageFactor = 100;
    function finalHealth(level) {
        return Math.round(6200 + Math.min(Math.max(1, level), 55) * 175);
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
        const pilots = crewSize(crew), cap = (1 + Number(t >= 52) + Number(t >= 104) + Number(t >= 180) + extra) * pilots;
        const longRage = 1 - Math.exp(-Math.max(0, t - 600) / 800);
        return { interval: Math.max(1.05, (5 + 24 * Math.exp(-t / 105) - 2.1 * longRage) / pilots), cap, minionCap: (9 + extra) * pilots };
    }
    function echoType(elapsed, serial) {
        const n = Math.max(0, Math.trunc(serial) || 0);
        if (elapsed >= 40 && n % 6 === 1) return 'matriarch';
        if (elapsed >= 85 && n % 6 === 4) return 'forge';
        if(elapsed>=110)return ['herald','reaver','oracle','sentinel_echo','venom_echo','rift_echo','scythe_echo','gravity_echo'][n%8];
        return ['herald', 'reaver', 'oracle'][n % 3];
    }

const echoNames=Object.freeze({herald:'HERALDO',reaver:'SEGADOR',oracle:'ORÁCULO',sentinel_echo:'CENTINELA DEL VACÍO',venom_echo:'HIDRA TÓXICA',rift_echo:'QUEBRANTADOR',scythe_echo:'GUADAÑA CARMESÍ',gravity_echo:'NÚCLEO GRAVÍTICO'});
function echoAttackPlan(e,p,phase,seq=1){const a=Math.atan2(p.y-e.y,p.x-e.x),x=e.x,y=e.y, point=(x,y,r)=>({x,y,r}),line=(x,y,q,len,width)=>({x,y,tx:x+Math.cos(q)*len,ty:y+Math.sin(q)*len,width}),radial=(n,start)=>Array.from({length:n},(_,i)=>start+i*TAU/n), plan={kind:e.t,x,y,a,color:e.c,left:Math.max(.7,1.08*(phase.warningScale||1)),damage:Math.round((32+phase.index*6)*(phase.damageScale||1)),marks:[],lines:[],angles:[]}; switch(e.t){case 'herald': plan.angles=radial(12+phase.index*2,a+.19);break; case 'reaver':plan.lines=[line(x,y,a,610,25)];plan.damage*=1.24;break;case 'oracle':plan.angles=[a-.26,a-.13,a,a+.13,a+.26];plan.speed=330;break;case 'sentinel_echo':plan.lines=[-2,-1,1,2].map(i=>line(p.x+Math.cos(a+TAU/4)*i*62-Math.cos(a)*310,p.y+Math.sin(a+TAU/4)*i*62-Math.sin(a)*310,a,620,19));break;case 'venom_echo':plan.marks=[point(p.x,p.y,57),point(p.x+Math.cos(a+.92)*115,p.y+Math.sin(a+.92)*115,48),point(p.x+Math.cos(a-.92)*115,p.y+Math.sin(a-.92)*115,48)];break;case 'rift_echo':plan.lines=[a+Math.PI/4,a-Math.PI/4].map(q=>line(p.x-Math.cos(q)*285,p.y-Math.sin(q)*285,q,570,23));break;case 'scythe_echo':plan.angles=Array.from({length:9},(_,i)=>a+(i-4)*.20);plan.speed=245;break;case 'gravity_echo':plan.marks=[point(p.x,p.y,97)];plan.angles=radial(14,a+seq*.2);break;default:plan.angles=radial(10,a);}return plan;}
function echoLineHit(l,p){const dx=l.tx-l.x,dy=l.ty-l.y,t=clamp(((p.x-l.x)*dx+(p.y-l.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-l.x-dx*t,p.y-l.y-dy*t)<=l.width+(p.r||0);}
function tickEchoAttack(e,dt,{players,hurt,shot}){const a=e.echoAttack;if(!a)return false;a.left-=dt;if(a.left>0)return true;e.echoAttack=null;e.recovery=.42; for(const p of players)if(p.hp>0&&(a.lines.some(l=>echoLineHit(l,p))||a.marks.some(m=>Math.hypot(p.x-m.x,p.y-m.y)<=m.r+(p.r||0))))hurt(p,a.damage);const fire=(q,v,x=a.x,y=a.y,extra={})=>shot({x,y,vx:Math.cos(q)*v,vy:Math.sin(q)*v,r:6,life:3.1,damage:a.damage*.64,color:a.color,...extra});for(const q of a.angles)fire(q,a.speed||225);if(a.kind==='venom_echo')for(const m of a.marks)for(let k=0;k<5;k++)fire(k*TAU/5+a.a,125,m.x,m.y,{status:VENOM});return false;}
function drawEchoAttack(c,e,t){const a=e.echoAttack;if(!a)return;c.save();c.strokeStyle=a.color;c.fillStyle=a.color;c.lineCap='butt';c.globalAlpha=.16;for(const m of a.marks){c.beginPath();c.arc(m.x,m.y,m.r,0,TAU);c.fill();}for(const l of a.lines){c.lineWidth=l.width*2;c.beginPath();c.moveTo(l.x,l.y);c.lineTo(l.tx,l.ty);c.stroke();}c.globalAlpha=.70+.22*Math.sin(t*21);c.lineWidth=2;c.setLineDash([9,7]);for(const m of a.marks){c.beginPath();c.arc(m.x,m.y,m.r,0,TAU);c.stroke();}for(const l of a.lines){c.beginPath();c.moveTo(l.x,l.y);c.lineTo(l.tx,l.ty);c.stroke();}c.setLineDash([]);c.globalAlpha=.70;c.lineWidth=3;for(const q of a.angles){c.beginPath();c.moveTo(a.x+Math.cos(q)*30,a.y+Math.sin(q)*30);c.lineTo(a.x+Math.cos(q)*93,a.y+Math.sin(q)*93);c.stroke();}c.restore();}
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
        pincher: ['100000001','210000012','321010123','033121330','003222300','001343100','012232210','100111001'],
        bomber: ['000111000','001232100','012232210','122343221','123242321','122343221','012232210','010111010','110000011'],
        venom: ['001000100','012101210','123212321','123343321','012333210','001242100','001232100','010111010','110000011'],
        seeker: ['000010000','000121000','001232100','012343210','123333321','121343121','010131010','000121000','000010000'],
        miner: ['011000110','122101221','123212321','012323210','001343100','012333210','123212321','122101221','011000110'],
        arc: ['001111000','012222100','123332110','123220210','123104321','012221232','001222321','000123210','000011100'],
        harrier: ['000111000','001232100','012343210','123333321','210121012','100232001','001212100','010101010','110000011'],
        pulse: ['001111100','012323210','123222321','132111231','121343121','132111231','123222321','012323210','001111100'],
        medic: ['001010100','012121210','123232321','123444321','124343421','123444321','012333210','100121001','000111000'],
        projector: ['110000011','122000221','123101321','123242321','012434210','001242100','123333321','123222321','001111100'],
        sweeper: ['111100001','122210012','123221123','012333321','001343210','012331000','123210000','122100000','111000000'],
        twister: ['000010010','001121121','012323210','003333321','100343210','210333210','321212100','012121000','001010000'],
        herald: ['00010001000','00121012100','01232123210','12323232321','12333233321','12233433221','01234343210','12333433321','12123232121','01221212210','10001010001'],
        reaver: ['10010001001','12121012121','13232123231','01323232310','01233433210','12334443321','12333433321','01223232210','00122222100','01101110110','10000000001'],
        oracle: ['00000100000','00001210000','00012321000','00123332100','01233433210','12334443321','01233433210','00123332100','00012321000','00001210000','00000100000'],
        sentinel_echo: ["011101110","122212221","123242321","122333221","012242210","001111100","010111010"],
        venom_echo: ["010101010","121212121","012343210","123333321","123242321","012333210","100111001"],
        rift_echo: ["000010000","101232101","123333321","012343210","123333321","101232101","000010000"],
        scythe_echo: ["111000000","122110000","012321100","012343210","001233321","000122221","000011110"],
        gravity_echo: ["001111100","012222210","123333321","123242321","123333321","012222210","001111100"],
        eternity: ['000100000001000','001210000012100','012321010123210','123232121232321','123233232332321','012333343333210','123334444433321','123344343443321','123334444433321','012333343333210','001233232332100','001232121232100','012321010123210','121210000012121','100100000001001']
    };
    function draw(ctx, e, time = 0, options = {}) {
        const key = Object.hasOwn(sprites, e.t) ? e.t : 'drone';
        const rows = sprites[key], unit = e.r < 11 ? 2 : e.r < 19 ? 3 : e.r < 35 ? 5 : 7;
        const c = e.c || catalog[key]?.c || '#d994ff';
        const pal = ['', '#252041', c, options.flash ? '#ffffff' : '#ffe9f7', '#101226'];
        const rowWidth = rows[0].length, x = Math.round(e.x), y = Math.round(e.y);
        if (!options.skipWarning) drawWarning(ctx, e, time);
        const bob = options.bob ?? Math.round(Math.sin(time * 9 + (e.ph || 0)) * 1.5);
        const hd = globalThis.window?.NeonSpriteArt;
        const modern = key === 'eternity'
            ? hd?.drawBoss(ctx, 'eternity', x, y, e.r * 3.42, { ...options, bob })
            : hd?.drawMob(ctx, key, x, y, Math.max(28, e.r * 2.8), { ...options, bob });
        if (!modern) for (let row = 0; row < rows.length; row++) for (let col = 0; col < rowWidth; col++) {
            const swatch = Number(rows[row][col]); if (!swatch) continue;
            const px = options.flip ? rowWidth - 1 - col : col;
            ctx.fillStyle = pal[options.flash && swatch === 2 ? 3 : swatch];
            ctx.fillRect(Math.round(x + (px - rowWidth / 2) * unit), Math.round(y + (row - rows.length / 2) * unit + bob), unit, unit);
        }
        if (key === 'eternity') {
            const px = x + Math.round(Math.cos(time * 1.9) * (e.r * 1.12 + 13));
            const py = y + Math.round(Math.sin(time * 1.9) * (e.r * 1.12 + 7));
            ctx.fillStyle = '#e0b0ff'; ctx.fillRect(px - 4, py - 4, 8, 8);
        }
    }
    function drawWarning(ctx, e, time) {
        const key = e.t, c = e.c || catalog[key]?.c || '#d994ff', x = Math.round(e.x), y = Math.round(e.y);
        if (e.wind > 0 && (e.targetMark || key === 'pulse' || key === 'sweeper')) {
            const mark = e.targetMark || e, move = volley[key];
            drawShotField(ctx, { x: mark.x, y: mark.y, area: move?.radius || (key === 'sweeper' ? 77 : 55), color: c, arm: e.wind }, time);
        } else if (e.wind > 0 && Number.isFinite(e.guideAngle)) {
            const length = ['sniper', 'oracle'].includes(key) ? 670 : volley[key]?.aim || (key === 'harrier' ? 185 : 245);
            const attacks = globalThis.window?.NeonCombatArt;
            if (attacks) attacks.drawAim(ctx, { ...e, x, y, c }, length, time);
            else {
                ctx.save(); ctx.strokeStyle = c; ctx.globalAlpha = .35 + .35 * Math.abs(Math.sin(time * 16));
                ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(x, y);
                ctx.lineTo(x + Math.cos(e.guideAngle) * length, y + Math.sin(e.guideAngle) * length); ctx.stroke(); ctx.restore();
            }
        }
    }

    const api = Object.freeze({ catalog, choose, stats, steer, tickSupport, absorbShield, drawSupport, stepShot, shotRadius, drawShotField, crewSize, wavePlan, isReinforcementBatch, separateCrowd, draw, drawWarning, finalStart, vulnerableAt, exposedHealth, exposedDamageFactor, finalHealth, finalPhase, finalRage, summonTypes, echoBroods, echoPressure, echoType, echoNames, echoAttackPlan, tickEchoAttack, drawEchoAttack });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonEnemies = api;
})();
