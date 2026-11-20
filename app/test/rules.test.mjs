import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,ORDINARY_CATALOG,CATALOG_BY_ID,START_COINS,newChessAccount,mint,buyOrdinary,sellOrdinary,equipAsset,unequipType,gearPower,loadout,startSpar,playerMove,aiReply,aiToMove,playerTurn,undoMove,resignGame,chessOf,listAsset,transferListing,restartRound,setupQuote,challengeReadiness,startDailyChallenge,claimReward,rewardQuote,challengeView,useHint} from '../dist/rules.mjs';
import {buyResearch,claimAchievement,careerLevel,villageState,awardExperience} from '../dist/village.mjs';
import {pickMove} from '../dist/chess.mjs';
import {prepareStage,runStage,STAGE_TEST_TIME as BASE} from './fixtures/stage-game.mjs';
test('catalog has 22 unique NFT models and 15 standard gear items weaker than their NFTs',()=>{
  assert.equal(CATALOG.length,22);assert.equal(new Set(CATALOG.map(m=>m.id)).size,22);assert.equal(ORDINARY_CATALOG.length,15);
  for(const item of ORDINARY_CATALOG){const nft=CATALOG_BY_ID[`${item.type}-${item.tier}`];assert.ok(item.power>=1&&item.power<=nft.power,item.id);}
});
test('standard gear is bought, upgraded with a 50% refund and sold back',()=>{
  const s=newChessAccount('A',BASE);assert.equal(s.coins,START_COINS);
  assert.ok(buyOrdinary(s,'coach',1,BASE));assert.equal(s.coins,850);
  assert.ok(buyOrdinary(s,'coach',2,BASE));assert.equal(s.coins,850-(360-75));
  assert.equal(buyOrdinary(s,'coach',1,BASE),false);assert.equal(gearPower(s,'coach').power,3);
  assert.ok(sellOrdinary(s,'coach',BASE));assert.equal(s.coins,850-285+180);assert.equal(gearPower(s,'coach').power,0);
  s.coins=10;assert.equal(buyOrdinary(s,'rewind',1,BASE),false);
});
test('NFTs are equipped once, cannot be listed while equipped and give the full effect',()=>{
  const s=newChessAccount('A',BASE),nft=mint(s,'coach-3');
  assert.ok(equipAsset(s,nft.id,BASE));assert.equal(gearPower(s,'coach').power,6);assert.equal(loadout(s).hints,6);
  assert.equal(listAsset(s,nft.id,50),false);assert.ok(unequipType(s,'coach',BASE));assert.ok(listAsset(s,nft.id,50));
  assert.equal(equipAsset(s,nft.id,BASE),false);assert.equal(gearPower(s,'coach').power,0);
  const crown=mint(s,'crown-1');equipAsset(s,crown.id,BASE);assert.deepEqual([loadout(s).hints,loadout(s).undos],[1,1]);
});
test('listings settle once, at the listed price, between different accounts',()=>{
  const accounts={A:newChessAccount('A',BASE),B:newChessAccount('B',BASE)},nft=mint(accounts.B,'vision-1');listAsset(accounts.B,nft.id,40);
  const a0=accounts.A.token,b0=accounts.B.token;
  assert.equal(transferListing(accounts,'A','B',nft.id,41),false);assert.equal(transferListing(accounts,'B','B',nft.id,40),false);
  assert.ok(transferListing(accounts,'A','B',nft.id,40));assert.equal(accounts.A.token,a0-40);assert.equal(accounts.B.token,b0+40);
  assert.ok(accounts.A.assets.some(a=>a.id===nft.id&&!a.listingPrice));assert.equal(transferListing(accounts,'A','B',nft.id,40),false);
});
test('a sparring game pays coins, XP and career progress exactly once',()=>{
  const s=newChessAccount('A',BASE);assert.ok(startSpar(s,1,'w','spar-seed',BASE));let now=BASE,guard=0;
  while(s.game.status==='playing'&&guard++<400){if(playerTurn(s)){now+=1000;assert.ok(playerMove(s,pickMove(chessOf(s.game),{level:4,seed:`p${guard}`}),now));}if(aiToMove(s))aiReply(s,now);}
  assert.equal(s.game.status,'won');assert.equal(s.coins,START_COINS+60);assert.equal(s.stars,10);assert.equal(villageState(s).wins,1);assert.ok(villageState(s).xp>=30);
  assert.equal(resignGame(s,now),false);assert.equal(startSpar(s,9,'w','x',now),false);
});
test('undo and hints are limited by the loadout and never apply to a finished game',()=>{
  const s=newChessAccount('A',BASE);buyOrdinary(s,'rewind',1,BASE);buyOrdinary(s,'coach',1,BASE);
  startSpar(s,1,'w','undo-seed',BASE);playerMove(s,'e2e4',BASE+1000);aiReply(s,BASE+1000);
  assert.ok(undoMove(s,BASE+2000));assert.equal(s.game.moves.length,0);assert.equal(undoMove(s,BASE+3000),false);
  assert.ok(useHint(s));assert.equal(useHint(s),false);
});
test('stage 1 is cleared, claimed with quest bonuses once, and needs a new round for stage 2',()=>{
  const s=newChessAccount('A',BASE),prep=prepareStage(s,1,BASE+1000);
  assert.equal(challengeReadiness(newChessAccount('B',BASE),'pawn-rush').ready,false);
  runStage(s,prep.now);const view=challengeView(s,BASE+600000);assert.equal(view.status,'completed');
  const quote=rewardQuote(s,BASE+600000);assert.equal(quote.base,24);const before=s.token;
  assert.ok(claimReward(s,BASE+600000));assert.equal(s.token,before+quote.total);assert.equal(claimReward(s,BASE+600000),false);
  assert.equal(startDailyChallenge(s,'knight-trail',BASE+700000),false);
  restartRound(s,BASE+800000);assert.equal(s.coins,START_COINS);assert.equal(s.token,before+quote.total);assert.equal(challengeView(s,BASE+800000).stage,2);
});
test('a new round can reuse the previous gear at current prices',()=>{
  const s=newChessAccount('A',BASE);buyOrdinary(s,'coach',2,BASE);buyOrdinary(s,'rewind',1,BASE);const nft=mint(s,'vision-1');equipAsset(s,nft.id,BASE);
  assert.equal(setupQuote(s).cost,360+130);restartRound(s,BASE+1000,{reuse:true});
  assert.equal(gearPower(s,'coach').power,3);assert.equal(gearPower(s,'vision').power,1);assert.equal(s.coins,START_COINS-490);
});
test('career research and achievements spend points and grant rewards',()=>{
  const s=newChessAccount('A',BASE),v=villageState(s);assert.equal(buyResearch(s,'tactics'),false);
  awardExperience(s,160);assert.equal(careerLevel(s),3);assert.equal(v.points,4);
  assert.ok(buyResearch(s,'tactics'));assert.equal(loadout(s).hints,1);assert.equal(v.points,3);
  v.wins=1;const coins=s.coins;assert.ok(claimAchievement(s,'first-win'));assert.equal(s.coins,coins+100);assert.equal(claimAchievement(s,'first-win'),false);
});
