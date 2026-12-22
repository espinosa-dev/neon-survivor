const test = require('node:test');
const assert = require('node:assert/strict');
const { createCampaign, MILKY, ANDROMEDA, PILOT, BOSS, STORAGE_PREFIX } = require('../public/game/campaign.js');

function setup(entries = new Map()) {
  let profile = null, failWrite = false;
  const getFaction = () => createCampaign({
    storage: () => ({
      getItem: key => entries.get(key),
      setItem: (key, entry) => {
        if (failWrite) throw Error('QuotaExceededError');
        entries.set(key, entry);
      }
    }),
    cloud: () => ({
      status: () => ({ signedIn: profile !== null }),
      flightOwner: () => profile
    })
  });
  const campaign = getFaction();
  const finish = (galaxyId, extra = {}) => campaign.completeRun({
    owner: campaign.owner(), galaxyId, bossId: BOSS[galaxyId], outcome: 'victory',
    finalBossDefeated: true, elapsedSeconds: 2400, mode: 'solo', ...extra
  });
  return { entries, campaign, getFaction, finish, profile: id => { profile = id; }, fail: () => { failWrite = true; } };
}

test('campaign unlocks only from a real in-engine final victory, and persists across reload', () => {
  const x = setup();
  assert.equal(x.campaign.isUnlocked(MILKY), true);
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), false);
  assert.equal(x.finish(ANDROMEDA).saved, false);
  const disallowed = [
    { preview: true }, { resumed: true }, { assisted: true }, { elapsedSeconds: 2399.999 },
    { mode: 'guest' }, { mode: 'host' }, { mode: 'online' }, { outcome: 'retreat' }, { owner: 'other' },
    { bossId: 'darkness' }, { finalBossDefeated: false }, { elapsedSeconds: Infinity }
  ];
  for (const flags of disallowed) assert.equal(x.finish(MILKY, flags).saved, false, JSON.stringify(flags));
  assert.deepEqual(x.finish(MILKY), { saved: true, unlockedGalaxy: ANDROMEDA, unlockedPilot: null, creditsEarned: 12 });
  assert.equal(x.getFaction().isUnlocked(ANDROMEDA), true);
  assert.equal(x.getFaction().ownsPilot(PILOT), false);
  assert.equal(x.finish(MILKY).saved, false);
  assert.equal(x.campaign.isUnlocked('whirlpool'), false);
});

test('Andromeda victory unlocks Refractor once, with bounded repeat credits and persisted equip', () => {
  const x = setup();
  assert.equal(x.campaign.equipPilot(PILOT), false);
  x.finish(MILKY);
  const first = x.finish(ANDROMEDA, { runId: 'flight-1' });
  assert.equal(first.unlockedPilot, PILOT);
  assert.equal(first.creditsEarned, 20);
  assert.equal(x.finish(ANDROMEDA, { runId: 'flight-1' }).saved, false);
  assert.equal(x.finish(ANDROMEDA).saved, false);
  assert.deepEqual(x.finish(ANDROMEDA, { runId: 'flight-2' }), { saved: true, unlockedGalaxy: null, unlockedPilot: null, creditsEarned: 6 });
  assert.equal(x.getFaction().ownsPilot(PILOT), true);
  assert.equal(x.campaign.equipPilot(PILOT), true);
  assert.equal(x.getFaction().equippedPilot(), PILOT);
  assert.equal(x.campaign.equipPilot(null), true);
  assert.equal(x.getFaction().equippedPilot(), null);
});

test('campaign training preserves normal ranks, cap, wallet and cosmetics', async () => {
  const untouched = JSON.stringify({ profile: { neons: 999, skins: ['default', 'ion'], dmg: 5 } });
  const x = setup(new Map([['neon-survivor.hangar.local.v1', untouched]]));
  x.finish(MILKY);
  assert.equal(await x.campaign.buyTraining(MILKY, 'explorer', 'dmg', 5), null);
  assert.equal(await x.campaign.buyTraining(ANDROMEDA, 'explorer', 'dmg', 4), null);
  assert.equal(await x.campaign.buyTraining(ANDROMEDA, PILOT, 'dmg', 5), null);
  const receipts = await Promise.all([0, 1, 2].map(() => x.campaign.buyTraining(ANDROMEDA, 'explorer', 'dmg', 5)));
  assert.deepEqual(receipts.map(row => row.rank), [6, 7, 8]);
  assert.equal(x.getFaction().effectiveRank(ANDROMEDA, 'explorer', 'dmg', 5), 8);
  assert.equal(x.campaign.effectiveRank(MILKY, 'explorer', 'dmg', 5), 5);
  assert.equal(x.campaign.effectiveRank(ANDROMEDA, 'aurora', 'dmg', 5), 5);
  x.finish(ANDROMEDA, { runId: 'fight' });
  await x.campaign.buyTraining(ANDROMEDA, 'explorer', 'dmg', 5);
  await x.campaign.buyTraining(ANDROMEDA, 'explorer', 'dmg', 5);
  assert.equal(await x.campaign.buyTraining(ANDROMEDA, 'explorer', 'dmg', 5), null);
  assert.equal(x.campaign.effectiveRank(ANDROMEDA, 'explorer', 'dmg', 5), 10);
  assert.equal(x.entries.get('neon-survivor.hangar.local.v1'), untouched);
});

test('campaign scopes local guests and distinct accounts and rejects switched owner', () => {
  const x = setup();
  const guest = x.campaign.owner();
  x.finish(MILKY);
  x.profile('0001');
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), false);
  assert.equal(x.finish(MILKY, { owner: guest }).saved, false);
  assert.equal(x.finish(MILKY).saved, true);
  x.profile('0002');
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), false);
  x.profile('');
  assert.equal(x.campaign.owner(), null);
  assert.equal(x.finish(MILKY).saved, false);
  x.profile('0001');
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), true);
  x.profile(null);
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), true);
  assert.deepEqual([...x.entries.keys()], [STORAGE_PREFIX+'guest', STORAGE_PREFIX+'account%3A0001']);
});

test('campaign reacts to committed changes only and ignores corrupt saves', () => {
  const x = setup(new Map([[STORAGE_PREFIX + 'guest', '{']]));
  let calls = 0;
  const unsub = x.campaign.subscribe(() => { calls++; });
  assert.equal(x.campaign.isUnlocked(ANDROMEDA), false);
  assert.equal(x.finish(MILKY).saved, true);
  assert.equal(calls, 1);
  unsub();
  x.fail();
  assert.equal(x.finish(ANDROMEDA).saved, false);
  assert.equal(x.campaign.ownsPilot(PILOT), false);
  assert.equal(calls, 1);
});test('Andromeda arsenal unlocks only after first victory, per pilot and account',()=>{
 const x=setup(),api=x.campaign; assert.equal(api.equipWeapon('explorer','andromeda_nebula'),false);
 x.finish(MILKY);assert.equal(api.equipWeapon('explorer','andromeda_nebula'),true);
 assert.equal(api.equipWeapon('bastion','andromeda_graviton'),true);assert.equal(api.equipWeapon('refractor','andromeda_nebula'),false);
 assert.equal(x.getFaction().equippedWeapon('explorer'),'andromeda_nebula');assert.equal(api.equippedWeapon('bastion'),'andromeda_graviton');x.profile('0001');assert.equal(api.equippedWeapon('explorer'),null);
});
test('new campaign skills remain exclusive',()=>{const sk=require('../public/game/skills.js');assert.equal(Object.keys(sk.campaignSkills).length,3); assert.equal(Object.keys(sk.campaignWeapons).length,3); const locked=sk.battleOffer(sk.create(),2,()=>.999,null,'explorer',false); const unlocked=sk.battleOffer(sk.create(),2,()=>.999,null,'explorer',true);assert.equal(Object.hasOwn(sk.campaignSkills,locked.id),false);assert.equal(Object.hasOwn(sk.campaignSkills,unlocked.id),true); assert.equal(sk.campaignGun('constructor'),null);});
test('seven galaxies advance in order and reject noncompetitive or premature victories',()=>{
 const {ROUTE,rankCap}=require('../public/game/campaign.js'),x=setup();
 assert.equal(ROUTE.length,7);assert.equal(x.campaign.highestUnlocked(),'milky-way');
 x.finish(MILKY);assert.equal(x.finish('asterion',{runId:'early'}).saved,false);
 assert.equal(x.finish(ANDROMEDA,{runId:'a'}).unlockedGalaxy,'kairon');
 assert.equal(x.finish('kairon',{runId:'short',elapsedSeconds:1199}).saved,false);
 assert.equal(x.finish('kairon',{runId:'cheat',preview:true}).saved,false);
 assert.equal(x.finish('kairon',{runId:'cheat2',mode:'host'}).saved,false);
 for(let i=2;i<ROUTE.length;i++){
   const id=ROUTE[i],receipt='victory-'+id,r=x.finish(id,{runId:receipt});
   assert.equal(r.saved,true);assert.equal(r.unlockedGalaxy,ROUTE[i+1]||null);
   assert.equal(x.finish(id,{runId:receipt}).saved,false);assert.equal(rankCap(id),5*(i+1));
 }
 assert.equal(x.campaign.highestUnlocked(),'nox');assert.deepEqual(x.getFaction().getState().victories,ROUTE);
});
test('old saves migrate and higher bought ranks are clipped in earlier galaxies',async()=>{
 const x=setup(new Map([[STORAGE_PREFIX+'guest',JSON.stringify({milkyWon:true,andromedaWon:true,credits:1000,training:{explorer:{dmg:5}}})]]));
 assert.equal(x.campaign.highestUnlocked(),'kairon');
 assert.equal(x.campaign.effectiveRank(ANDROMEDA,'explorer','dmg',5),10);
 const row=await x.campaign.buyTraining('kairon','explorer','dmg',5);assert.equal(row.rank,11);assert.equal(row.cap,15);
 assert.equal(x.campaign.effectiveRank(ANDROMEDA,'explorer','dmg',5),10);assert.equal(x.campaign.effectiveRank(MILKY,'explorer','dmg',5),5);
 assert.equal(await x.campaign.buyTraining(ANDROMEDA,'explorer','dmg',5),null);
});
test('cosmetics are earned only from catalog encounters, persist locally, and never touch cloud profile',()=>{
 const entries=new Map([[STORAGE_PREFIX+'guest',JSON.stringify({milkyWon:true,andromedaWon:true,credits:20})]]);
 let identity=null;const c=createCampaign({storage:()=>({getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)}),cloud:()=>({status:()=>({signedIn:identity!==null}),flightOwner:()=>identity}),catalog:()=>({kairon:{destinations:[{id:'vespera',boss:{id:'seraph'},reward:{kind:'outfit',value:'vespera-outfit',name:'Atuendo Vespera'}}]}})});
 const valid={galaxyId:'kairon',owner:c.owner(),mode:'solo',runId:'run-1',encounterId:'vespera',outfitId:'vespera-outfit',defeated:true};
 assert.equal(c.claimOutfit({...valid,preview:true}),false);assert.equal(c.claimOutfit({...valid,encounterId:'other'}),false);assert.equal(c.claimOutfit(valid),true);assert.equal(c.claimOutfit(valid),false);
 assert.equal(c.equipOutfit('explorer','vespera-outfit'),true);assert.equal(c.equippedOutfit('explorer'),'vespera-outfit');assert.equal(c.getState().credits,20);
 identity='account-1';assert.equal(c.ownsOutfit('vespera-outfit'),false);assert.equal(c.equippedOutfit('explorer'),null);
});
