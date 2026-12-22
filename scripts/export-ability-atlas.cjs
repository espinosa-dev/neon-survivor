'use strict';
// Rebuild the README's actual in-game icons and table, without redrawing game art.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {catalog, campaignWeapons} = require('../public/game/skills.js');
const {svg} = require('../public/game/ability-art.js');
const {weapons} = require('../public/game/ship-encounters.js');
const iconDir = path.join(root, 'docs', 'media', 'equipamiento');
fs.mkdirSync(iconDir, { recursive: true });
function icon(id) {
    const source = svg(id);
    if (!source.startsWith('<svg')) throw Error('Missing ability art: '+id);
    fs.writeFileSync(path.join(iconDir,id+'.svg'),source+'\n');
    return '<img src="docs/media/equipamiento/'+id+'.svg" width="36" height="36" alt="">';
}
const rows = Object.entries(catalog).map(([id,skill]) => '| '+icon(id)+' | **'+skill.name+'** | '+skill.desc+' | '+skill.time.toLocaleString('es-ES')+' s |');
const weaponsRows = Object.entries({...weapons,...campaignWeapons}).map(([id,g]) => '| '+icon(id)+' | **'+g.name+'** | '+({
    standard:'Arma de serie equilibrada; lista desde la primera partida.',
    rockets:'Cohetes con daño de área al impacto.',
    burst:'Ráfagas de proyectiles concentrados.',
    lance:'Disparos veloces que atraviesan enemigos.',
    scatter:'Abanico de proyectiles, eficaz de cerca.',andromeda_nebula:'Arma de Andrómeda: ráfaga de tres proyectiles con perforación.',andromeda_graviton:'Arma de Andrómeda: explosión gravitónica.',andromeda_pulsar:'Arma de Andrómeda: abanico perforante con rebote.'
}[id] || 'Arma obtenida al vencer en un abordaje.')+' |');
const lines = [
    '<!-- ABILITIES-START -->','',
    'Las **'+Object.keys(catalog).length+' habilidades activas** tienen cuatro rangos. La última columna indica la recarga base, sin reducciones de rango ni del piloto.','',
    '| Icono | Habilidad | Qué hace | Recarga base |','| :---: | --- | --- | ---: |',...rows,'',
    '### Armas principales','',
    '| Icono | Arma | Qué hace |','| :---: | --- | --- |',...weaponsRows,'',
    '<!-- ABILITIES-END -->'
].join('\n');
const file=path.join(root,'README.md');
const readme=fs.readFileSync(file,'utf8');
if (!/<!-- ABILITIES-START -->[\s\S]+?<!-- ABILITIES-END -->/.test(readme)) throw Error('README lacks the generated section markers');
fs.writeFileSync(file,readme.replace(/<!-- ABILITIES-START -->[\s\S]+?<!-- ABILITIES-END -->/,()=>lines));
