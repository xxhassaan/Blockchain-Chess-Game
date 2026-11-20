import test from 'node:test';
import assert from 'node:assert/strict';
import {CHALLENGES,challengeView,dailyState,dayEnd,today,activeChallenge,retryChallenge} from '../dist/daily-challenge.mjs';
import {newChessAccount,buyOrdinary,startDailyChallenge,retryDailyChallenge,syncGame,startSpar,playerMove} from '../dist/rules.mjs';
import {challengeEntry} from '../dist/challenge-entry.mjs';
const BASE=Date.parse('2030-05-12T10:00:00+08:00');
test('five stages escalate in time, level and reward',()=>{
  assert.deepEqual(CHALLENGES.map(p=>p.seconds),[300,420,540,660,900]);assert.deepEqual(CHALLENGES.map(p=>p.reward),[24,32,44,60,80]);assert.deepEqual(CHALLENGES.map(p=>p.level),[1,2,3,4,5]);
  for(const p of CHALLENGES)assert.equal(p.goals[0].kind,'win');
});
test('days reset at 00:00 Beijing time',()=>{
  assert.equal(today(Date.parse('2030-05-12T23:59:59+08:00')),'2030-05-12');assert.equal(today(Date.parse('2030-05-13T00:00:00+08:00')),'2030-05-13');assert.equal(dayEnd(BASE),Date.parse('2030-05-13T00:00:00+08:00'));
});
test('a challenge needs the stage gear, times out in real time, and can be retried',()=>{
  const s=newChessAccount('A',BASE);assert.equal(startDailyChallenge(s,'pawn-rush',BASE),false);buyOrdinary(s,'coach',1,BASE);
  assert.ok(startDailyChallenge(s,'pawn-rush',BASE));assert.equal(challengeView(s,BASE+1000).remaining,299);assert.ok(activeChallenge(s,BASE+1000));
  assert.equal(syncGame(s,BASE+299000),false);assert.equal(playerMove(s,'e2e4',BASE+301000),null);assert.equal(syncGame(s,BASE+301000),false);
  assert.equal(challengeView(s,BASE+301000).status,'expired');assert.equal(s.game.status,'expired');
  assert.ok(retryDailyChallenge(s,BASE+302000));assert.equal(challengeView(s,BASE+302000).status,'active');assert.equal(challengeView(s,BASE+302000).attempts,2);
});
test('there must be enough time left in the day for the whole stage',()=>{
  const late=Date.parse('2030-05-12T23:57:00+08:00'),s=newChessAccount('A',late);buyOrdinary(s,'coach',1,late);
  assert.equal(startDailyChallenge(s,'pawn-rush',late),false);assert.equal(challengeEntry(s,late).issues.some(i=>i.kind==='time'),true);
});
test('sparring cannot run while a challenge is ticking',()=>{
  const s=newChessAccount('A',BASE);buyOrdinary(s,'coach',1,BASE);startDailyChallenge(s,'pawn-rush',BASE);assert.equal(startSpar(s,1,'w','seed',BASE+1000),false);
});
