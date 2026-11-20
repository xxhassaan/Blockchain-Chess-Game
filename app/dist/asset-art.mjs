import {TYPE_ICONS} from './rules.mjs';
import {SKINS,BOARD_SKINS} from './pieces.mjs';
const PALETTE={coach:['#2f6f8f','#9ad0e6'],rewind:['#7a4f9a','#d9b8f0'],vision:['#2f7d5a','#a6e4c1'],treasury:['#a2761f','#f3d58a'],academy:['#8f3f4f','#f0b3bd'],pieces:['#27465c','#9cc7e0'],board:['#6a4a32','#e2c79e'],crown:['#a2761f','#ffe08a']};
export function assetArt(model,{ordinary=false}={}){
 const [dark,light]=PALETTE[model.type]||PALETTE.coach,id=`g${model.id.replace(/[^a-z0-9]/gi,'')}${ordinary?'o':'n'}`;
 const stars='★'.repeat(model.tier);
 let center=`<text x="100" y="118" text-anchor="middle" font-size="68">${TYPE_ICONS[model.type]}</text>`;
 if(model.type==='board'){const b=BOARD_SKINS[model.skin];center=`<g transform="translate(52 50)">${Array.from({length:16},(_,i)=>`<rect x="${(i%4)*24}" y="${Math.floor(i/4)*24}" width="24" height="24" fill="${(i+Math.floor(i/4))%2?b.dark:b.light}"/>`).join('')}</g>`;}
 if(model.type==='pieces'){const k=SKINS[model.skin];center=`<circle cx="76" cy="100" r="26" fill="${k.w[0]}" stroke="${k.w[1]}" stroke-width="4"/><circle cx="124" cy="100" r="26" fill="${k.b[0]}" stroke="${k.b[1]}" stroke-width="4"/><text x="76" y="112" text-anchor="middle" font-size="32" fill="${k.w[1]}">♞</text><text x="124" y="112" text-anchor="middle" font-size="32" fill="${k.b[1]}">♞</text>`;}
 return `<svg class="asset-art" viewBox="0 0 200 160" role="img" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs><rect width="200" height="160" rx="18" fill="url(#${id})"/>${ordinary?'<rect x="6" y="6" width="188" height="148" rx="14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="6 5" stroke-width="2"/>':'<rect x="6" y="6" width="188" height="148" rx="14" fill="none" stroke="#ffe08a" stroke-width="3"/>'}${center}<text x="100" y="148" text-anchor="middle" font-size="15" fill="#fff" letter-spacing="3">${stars}</text></svg>`;
}
