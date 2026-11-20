import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {translate,searchMatches} from '../dist/i18n.mjs';
import {ENGLISH} from '../dist/translations.mjs';
import {CATALOG,ORDINARY_CATALOG,TYPE_NAMES,effectText} from '../dist/rules.mjs';
import {CHALLENGES} from '../dist/daily-challenge.mjs';
import {ACHIEVEMENTS,RESEARCH} from '../dist/village.mjs';
const han=/\p{Script=Han}/u,dist=new URL('../dist/',import.meta.url);
test('every translation is clean English',()=>{for(const [zh,en] of Object.entries(ENGLISH))assert.ok(en&&(!han.test(en)||zh==='简体中文'),zh);});
test('catalog, gear, stages, research and achievements are fully translated',()=>{
  const texts=[...Object.values(TYPE_NAMES),...CATALOG.flatMap(m=>[m.name,effectText(m)]),...ORDINARY_CATALOG.flatMap(m=>[m.name,effectText(m)]),...CHALLENGES.flatMap(p=>[p.name,p.difficulty,p.tip,...p.goals.map(g=>g.label)]),...ACHIEVEMENTS.flatMap(a=>[a.name,a.desc]),...RESEARCH.flatMap(r=>r.description.slice(0,1))];
  for(const t of texts)assert.ok(!han.test(translate(t,'en')),`${t} -> ${translate(t,'en')}`);
});
test('every Chinese string in the interface sources has an English rendering',()=>{
  const missing=new Set(),files=['index.html','game.js','rules.mjs','village.mjs','daily-challenge.mjs','challenge-entry.mjs','pieces.mjs'];
  for(const file of files){
    const source=fs.readFileSync(new URL(file,dist),'utf8').replace(/<meta[^>]*>/g,'');
    for(const m of source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)){
      const raw=(m[1]||m[2]||m[3]||'').replace(/\$\{[^}]*\}/g,'7');
      for(const piece of raw.split(/<[^>]*>/)){const t=piece.trim();if(han.test(t)&&t!=='简体中文'&&!/^7:7:7/.test(t)&&han.test(translate(t,'en')))missing.add(t);}
    }
  }
  assert.deepEqual([...missing],[]);
});
test('Chinese and English search find the same assets',()=>{
  assert.equal(searchMatches('coach','启明教练'),true);assert.equal(searchMatches('启明','启明教练'),true);assert.equal(searchMatches('zzz','启明教练'),false);
});
test('Chinese stays unchanged',()=>{assert.equal(translate('兵卒初阵','zh-CN'),'兵卒初阵');assert.equal(translate('兵卒初阵','en'),'Pawn Vanguard');});
