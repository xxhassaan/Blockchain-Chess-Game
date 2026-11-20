import test from 'node:test';
import assert from 'node:assert/strict';
import {keccak256,toUtf8Bytes} from 'ethers';
import {newChessAccount,challengeView} from '../dist/rules.mjs';
import {enableTrace} from '../dist/trace.mjs';
import {replayGame,ProofError} from '../backend/replay.mjs';
import {prepareStage,runStage,STAGE_TEST_TIME as BASE} from '../test/fixtures/stage-game.mjs';
const player='0x0000000000000000000000000000000000000a11';
function completed(){
  const s=newChessAccount(player,BASE);enableTrace(s);const prep=prepareStage(s,1,BASE+1000);s.chainAttempt={nonce:7};
  const result=runStage(s,prep.now),attempt={nonce:7,stage:1,startedAt:Math.floor(prep.now/1000),endsAt:Math.floor(prep.now/1000)+300,roundId:keccak256(toUtf8Bytes(s.round.id))};
  return {s,attempt,now:result.now};
}
test('server replays a completed stage from an empty round without trusting client totals',()=>{
  const {s,attempt,now}=completed();assert.equal(challengeView(s,now).status,'completed');
  const result=replayGame({player,proof:s.proof,ownedAssets:[],attempt,now,forReward:true});
  assert.deepEqual(result.state.village,s.village);assert.equal(result.state.coins,s.coins);assert.deepEqual(result.state.game.moves,s.game.moves);assert.equal(result.state.daily.challenge.status,'completed');assert.equal(result.bonusMask,0);
});
test('forged results, free gear and unsupported actions cannot earn a voucher',()=>{
  const {s,attempt,now}=completed(),replay=proof=>replayGame({player,proof,ownedAssets:[],attempt,now,forReward:true});
  const fake=structuredClone(s.proof);fake.events=[];fake.status='completed';assert.throws(()=>replay(fake),ProofError);
  const unknown=structuredClone(s.proof);unknown.events.push({op:'setCoins',args:[1000000]});assert.throws(()=>replay(unknown),ProofError);
  const noGear=structuredClone(s.proof);noGear.events=noGear.events.filter(e=>e.op!=='buy');assert.throws(()=>replay(noGear),ProofError);
  const illegal=structuredClone(s.proof);const index=illegal.events.findIndex(e=>e.op==='move');illegal.events[index].args[0]='e2e5';assert.throws(()=>replay(illegal),ProofError);
});
const attemptEnd=a=>a.endsAt*1000+1000;
test('the final move cannot be cut off or timestamped after the deadline',()=>{
  const {s,attempt,now}=completed(),replay=proof=>replayGame({player,proof,ownedAssets:[],attempt,now,forReward:true});
  const cut=structuredClone(s.proof);cut.events.pop();assert.throws(()=>replay(cut),ProofError);
  const early=structuredClone(s.proof);const last=early.events.filter(e=>e.op==='move').at(-1);last.args[1]=attemptEnd(attempt);assert.throws(()=>replay(early),ProofError);
});
test('an unowned NFT, stale attempt, wrong round and late completion are rejected',()=>{
  const {s,attempt,now}=completed(),args={player,proof:s.proof,ownedAssets:[],attempt,now,forReward:true};
  const nft=structuredClone(s.proof);nft.initial.assets=[{id:'NFT-CHAIN-999',modelId:'coach-1'}];assert.throws(()=>replayGame({...args,proof:nft}),ProofError);
  assert.throws(()=>replayGame({...args,attempt:{...attempt,nonce:8}}),ProofError);
  assert.throws(()=>replayGame({...args,attempt:{...attempt,roundId:keccak256(toUtf8Bytes('another'))}}),ProofError);
  assert.throws(()=>replayGame({...args,attempt:{...attempt,endsAt:attempt.startedAt+20}}),ProofError);
});
test('checkpoint replay returns the verified career without requiring a completed challenge',()=>{
  const {s,now}=completed(),result=replayGame({player,proof:s.proof,ownedAssets:[],now,attempt:null,forReward:false});
  assert.equal(result.state.village.wins,1);assert.match(result.careerHash,/^0x[\da-f]{64}$/);
});
