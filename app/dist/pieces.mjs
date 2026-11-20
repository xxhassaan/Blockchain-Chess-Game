const SHAPES={
 p:'<circle cx="50" cy="30" r="12"/><path d="M36 74Q38 54 50 47Q62 54 64 74Z"/><rect x="28" y="72" width="44" height="10" rx="5"/>',
 r:'<path d="M30 44V22h9v8h8v-8h6v8h8v-8h9v22Z"/><path d="M35 44h30l3 28H32Z"/><rect x="26" y="72" width="48" height="10" rx="5"/>',
 n:'<path d="M30 74C30 58 38 50 45 42C40 41 35 43 31 47C28 38 40 24 54 22L58 14L63 24C73 30 75 46 72 60C71 66 72 70 73 74Z"/><circle cx="56" cy="34" r="3" class="eye"/><rect x="26" y="72" width="48" height="10" rx="5"/>',
 b:'<circle cx="50" cy="15" r="5"/><path d="M50 21C59 21 64 29 64 36C64 45 57 49 57 56C57 62 61 66 64 73H36C39 66 43 62 43 56C43 49 36 45 36 36C36 29 41 21 50 21Z"/><path d="M45 36h10M50 31v10" class="cut"/><rect x="26" y="72" width="48" height="10" rx="5"/>',
 q:'<path d="M27 74L21 34L38 52L44 26L50 50L56 26L62 52L79 34L73 74Z"/><circle cx="21" cy="30" r="5"/><circle cx="44" cy="22" r="5"/><circle cx="56" cy="22" r="5"/><circle cx="79" cy="30" r="5"/><rect x="26" y="72" width="48" height="10" rx="5"/>',
 k:'<rect x="46.5" y="10" width="7" height="24" rx="2"/><rect x="39" y="17" width="22" height="7" rx="2"/><path d="M32 74C31 58 36 47 50 42C64 47 69 58 68 74Z"/><path d="M38 60h24" class="cut"/><rect x="26" y="72" width="48" height="10" rx="5"/>'
};
export const SKINS={
 classic:{w:['#f7f0df','#40342a'],b:['#33333d','#0d0d12']},
 jade:{w:['#c8f2dd','#1f6b55'],b:['#1f6b55','#073326']},
 obsidian:{w:['#e2e0f4','#2b2742'],b:['#221c33','#8f7bff']},
 gilded:{w:['#ffeaa8','#7a5712'],b:['#6b4d12','#ffd75e']}
};
export const BOARD_SKINS={
 classic:{light:'#efdcb5',dark:'#b08357'},walnut:{light:'#e9d0a6',dark:'#8b5a3c'},
 marble:{light:'#eef1f4',dark:'#8d9bb3'},starlight:{light:'#d8d3f4',dark:'#4b4690'}
};
export const SKIN_NAMES={classic:'经典木质',jade:'翡翠',obsidian:'黑曜',gilded:'鎏金',walnut:'胡桃木',marble:'大理石',starlight:'星辉'};
export function pieceSvg(type,color,skin='classic'){
 const [fill,stroke]=(SKINS[skin]||SKINS.classic)[color];
 return `<svg class="pc" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${SHAPES[type].replace(/class="cut"/g,`fill="none" stroke="${stroke}" stroke-width="3"`).replace(/class="eye"/g,`fill="${stroke}" stroke="none"`)}</g></svg>`;
}
