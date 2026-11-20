import {Chess,replayMoves,pickMove,WHITE,BLACK} from './chess.mjs';
import {trace,enableTrace} from './trace.mjs';
import {nftId} from './economy.mjs';
import {villageState,researchRank,awardExperience,recordCareerGame} from './village.mjs';
import {CHALLENGES,dailyState,challengeView,beginChallenge,retryChallenge,finishChallengeGame,claimDailyReward,challengePlan,RETRYABLE} from './daily-challenge.mjs';
export {CHALLENGES,dailyState,challengeView,challengePlan};

export const START_COINS=1000;
export const SPAR_COINS=[0,60,90,130,180,240];
export const SELL_REFUND_RATE=.5;
export const TIERS=['基础','改良','高效'];
export const TYPE_NAMES={coach:'棋艺教练',rewind:'悔棋沙漏',vision:'战场视野',treasury:'棋社金库',academy:'棋艺学院',pieces:'棋子套装',board:'棋盘',crown:'王冠徽章'};
export const TYPE_ICONS={coach:'💡',rewind:'⏪',vision:'👁',treasury:'💰',academy:'🎓',pieces:'♞',board:'▦',crown:'♛'};
export const SLOTS=['coach','rewind','vision','treasury','academy','pieces','board','crown'];
export const ORDINARY_TYPES=['coach','rewind','vision','treasury','academy'];
export const COSMETIC_TYPES=['pieces','board','crown'];
const family=(type,names,prices,powers,skins)=>names.map((name,i)=>({id:`${type}-${i+1}`,type,tier:i+1,name,price:prices[i],power:powers[i],...(skins?{skin:skins[i]}:{})}));
export const CATALOG=[
 ...family('coach',['启明教练','名师教练','宗师教练'],[24,58,110],[2,4,6]),
 ...family('rewind',['流沙悔棋钟','星砂悔棋钟','时光悔棋钟'],[22,52,100],[1,2,3]),
 ...family('vision',['鹰眼视野','慧眼视野','天眼视野'],[26,60,116],[1,2,3]),
 ...family('treasury',['铜匣金库','银匣金库','金匣金库'],[30,70,130],[10,20,30]),
 ...family('academy',['见习学院','名门学院','皇家学院'],[28,66,124],[10,20,30]),
 ...family('pieces',['翡翠棋子','黑曜棋子','鎏金棋子'],[36,80,150],[0,0,0],['jade','obsidian','gilded']),
 ...family('board',['胡桃木棋盘','大理石棋盘','星辉棋盘'],[34,78,146],[0,0,0],['walnut','marble','starlight']),
 {id:'crown-1',type:'crown',tier:3,name:'王者之冠',price:180,power:1}
];
export const CATALOG_BY_ID=Object.fromEntries(CATALOG.map(m=>[m.id,m]));
const GRADE_RATIO=[.6,.75,.9],ORDINARY_PRICES={coach:[150,360,700],rewind:[130,320,620],vision:[160,380,740],treasury:[200,460,860],academy:[180,420,800]};
export const ORDINARY_CATALOG=ORDINARY_TYPES.flatMap(type=>[1,2,3].map(grade=>{
 const nft=CATALOG_BY_ID[`${type}-${grade}`];
 return {id:`ord-${type}-${grade}`,type,tier:grade,ordinary:true,name:`${TIERS[grade-1]}${TYPE_NAMES[type]}`,price:ORDINARY_PRICES[type][grade-1],power:Math.max(1,Math.floor(nft.power*GRADE_RATIO[grade-1]))};
}));
export const ORDINARY_BY_ID=Object.fromEntries(ORDINARY_CATALOG.map(m=>[m.id,m]));
export const ordinaryItem=(type,grade)=>ORDINARY_BY_ID[`ord-${type}-${grade}`]||null;
export const QUESTS=[
 {id:'checks',icon:'⚡',name:'累计将军 6 次',desc:'将军次数跨越多轮累计',metric:'checks',target:6,reward:8},
 {id:'captures',icon:'⚔',name:'累计吃子 12 枚',desc:'吃子数量跨越多轮累计',metric:'captures',target:12,reward:12},
 {id:'wins',icon:'🏆',name:'累计获胜 4 局',desc:'对弈与挑战的胜局累计',metric:'wins',target:4,reward:20}
];
export function effectText(m){
 const p=m.power;
 switch(m.type){
  case 'coach':return `每局可请求 ${p} 次教练提示，提示搜索第 ${m.tier} 档`;
  case 'rewind':return `每局可悔棋 ${p} 次，撤回己方上一步与对手应对`;
  case 'vision':return p>=3?'标出己方受攻击的棋子、对手攻击范围与可吃掉的目标':p===2?'标出己方受攻击的棋子与对手攻击范围':'标出己方受攻击且缺少保护的棋子';
  case 'treasury':return `对弈棋币奖励 ＋${p}%`;
  case 'academy':return `对弈经验奖励 ＋${p}%`;
  case 'pieces':return '专属棋子外观，不影响胜负';
  case 'board':return '专属棋盘外观，不影响胜负';
  default:return '每局额外 1 次提示与 1 次悔棋，并佩戴金色王冠';
 }
}
export const summaryText=m=>`${TYPE_NAMES[m.type]} · ${effectText(m)}`;

const emptyGear=()=>Object.fromEntries(SLOTS.map(t=>[t,{grade:0,paid:0,assetId:null}]));
export function mint(s,modelId,paid=null){
 const m=CATALOG_BY_ID[modelId];if(!m)throw Error('Unknown model');
 const a={id:nftId(s.accountId,s.nextAsset++),modelId,paid:paid??m.price,enabled:true};s.assets.push(a);return a;
}
export function normalizeState(s){
 s.coins??=START_COINS;s.token??=0;s.stars??=0;s.assets??=[];s.nextAsset??=1;s.questsClaimed??=[];s.favorites??=[];s.gameSerial??=0;
 s.gear??={};for(const t of SLOTS)s.gear[t]={grade:0,paid:0,assetId:null,...s.gear[t]};
 s.roundSerial??=1;s.round??={id:`${s.accountId||'local'}:${s.roundSerial}:${Date.now()}`,serial:s.roundSerial,startedAt:Date.now(),builds:0,rewardClaimed:false};
 s.game??=null;s.savedSetup??=null;
 s.preferences={sound:true,volume:.5,effects:true,coords:true,animations:true,...s.preferences};
 villageState(s);
 return s;
}
export function restartRound(s,now=Date.now(),{reuse=false}={}){
 const daily=dailyState(s,now);if(daily.challenge&&['active','completed','failed'].includes(daily.challenge.status))daily.challenge.status='expired';
 const current=gearSnapshot(s),previous=current.length?current:(s.savedSetup||[]),serial=(s.roundSerial||0)+1;
 s.roundSerial=serial;s.round={id:`${s.accountId||'local'}:${serial}:${now}`,serial,startedAt:now,builds:0,rewardClaimed:false};
 s.coins=START_COINS;s.stars=0;s.gear=emptyGear();s.game=null;s.savedSetup=previous;
 if(s.proof)enableTrace(s,s.proof.nextCheckpoint??s.proof.initial.checkpoint??null);
 if(reuse)applySetup(s,previous,now);
 return s;
}
export function newChessAccount(accountId='A',now=Date.now()){
 const s=normalizeState({accountId,token:accountId==='guest'?0:accountId==='B'?260:120,assets:[],round:{id:`${accountId}:1:${now}`,serial:1,startedAt:now,builds:0,rewardClaimed:false},roundSerial:1});
 return s;
}
export function gearSnapshot(s){return SLOTS.map(t=>({type:t,grade:s.gear?.[t]?.grade||0,assetId:s.gear?.[t]?.assetId||null})).filter(x=>x.grade||x.assetId)}
export function setupQuote(s){
 const current=gearSnapshot(s),setup=current.length?current:(s.savedSetup||[]);
 const items=setup.filter(x=>x.grade>0).map(x=>ordinaryItem(x.type,x.grade)).filter(Boolean);
 const nfts=setup.filter(x=>x.assetId&&s.assets.some(a=>a.id===x.assetId&&!a.listingPrice));
 return {items,nfts,cost:items.reduce((n,i)=>n+i.price,0)};
}
function applySetup(s,snapshot,now){
 for(const x of snapshot){
  if(x.grade>0&&ORDINARY_TYPES.includes(x.type))buyOrdinary(s,x.type,x.grade,now);
  if(x.assetId&&s.assets.some(a=>a.id===x.assetId&&!a.listingPrice))equipAsset(s,x.assetId,now);
 }
}

export function gearPower(s,type){
 const slot=s.gear[type],none={source:null,power:0,tier:0,name:'',model:null};let best=none;
 const asset=slot?.assetId&&s.assets.find(a=>a.id===slot.assetId&&!a.listingPrice),model=asset&&CATALOG_BY_ID[asset.modelId];
 if(model)best={source:'nft',power:model.power,tier:model.tier,name:model.name,model,asset};
 if(slot?.grade>0){const o=ordinaryItem(type,slot.grade);if(o&&(best.source===null||o.power>best.power))best={source:'ordinary',power:o.power,tier:o.tier,name:o.name,model:o};}
 return best;
}
export function buyOrdinary(s,type,grade,now=Date.now()){
 const item=ordinaryItem(type,grade),slot=s.gear[type];if(!item||!slot||grade<=slot.grade)return false;
 const refund=Math.floor(slot.paid*SELL_REFUND_RATE),net=item.price-refund;if(!Number.isSafeInteger(s.coins)||s.coins<net)return false;
 s.coins-=net;slot.grade=grade;slot.paid=item.price;s.round.builds++;trace(s,'buy',[type,grade,now]);return true;
}
export const sellQuote=(s,type)=>{const slot=s.gear[type];return slot?.grade>0?Math.floor(slot.paid*SELL_REFUND_RATE):0};
export function sellOrdinary(s,type,now=Date.now()){
 const slot=s.gear[type];if(!slot||slot.grade<=0)return false;
 s.coins+=Math.floor(slot.paid*SELL_REFUND_RATE);slot.grade=0;slot.paid=0;trace(s,'sell',[type,now]);return true;
}
export function equipAsset(s,id,now=Date.now()){
 const a=s.assets.find(x=>x.id===id),m=a&&CATALOG_BY_ID[a.modelId];
 if(!m||a.listingPrice||SLOTS.some(t=>s.gear[t].assetId===id))return false;
 s.gear[m.type].assetId=id;s.round.builds++;trace(s,'equip',[id,now]);return true;
}
export function unequipType(s,type,now=Date.now()){
 const slot=s.gear[type];if(!slot?.assetId)return false;slot.assetId=null;trace(s,'unequip',[type,now]);return true;
}
export const equippedSlot=(s,id)=>SLOTS.find(t=>s.gear[t].assetId===id)||null;
export const skinOf=(s,type)=>gearPower(s,type).model?.skin||'classic';

export function loadout(s){
 const coach=gearPower(s,'coach'),rewind=gearPower(s,'rewind'),vision=gearPower(s,'vision'),crown=gearPower(s,'crown').power>0?1:0;
 return {hints:coach.power+crown+researchRank(s,'tactics'),undos:rewind.power+crown+Math.ceil(researchRank(s,'endgame')/2),vision:vision.power,coachTier:coach.tier||1};
}
const bonusPercent=(s,type)=>gearPower(s,type).power;

const cache=new WeakMap();
export function chessOf(game){
 let chess=cache.get(game);
 if(!chess||chess.history.length!==game.moves.length){chess=replayMoves(game.moves);if(!chess)throw Error('Stored game is not valid.');cache.set(game,chess);}
 return chess;
}
const colorValue=c=>c==='w'?WHITE:BLACK;
export function statsOf(chess,color){
 const stats={captures:0,checks:0,castles:0,promotions:0,lost:0,queenLost:0,moves:0};
 for(const r of chess.history){
  if(r.color===color){stats.moves++;if(r.capture)stats.captures++;if(r.check)stats.checks++;if(r.castle)stats.castles++;if(r.promo)stats.promotions++;}
  else if(r.capture){stats.lost++;if(r.capture==='q')stats.queenLost++;}
 }
 return stats;
}
function makeGame(s,mode,level,color,seed,now){
 const load=loadout(s);
 return {id:`${s.round.id}:g${++s.gameSerial}`,mode,level,color,seed:String(seed),startedAt:now,moves:[],status:'playing',reason:null,payout:null,
  hints:{used:0,max:load.hints},undos:{used:0,max:load.undos},vision:load.vision,coachTier:load.coachTier,stats:{captures:0,checks:0,castles:0,promotions:0,lost:0,queenLost:0,moves:0}};
}
export const playerTurn=s=>{const g=s.game;return !!g&&g.status==='playing'&&chessOf(g).turn===colorValue(g.color)};
export const aiToMove=s=>{const g=s.game;return !!g&&g.status==='playing'&&chessOf(g).turn!==colorValue(g.color)};
function abandonCurrent(s){if(s.game?.status==='playing')s.game.status='abandoned';}
function syncAttempt(s,g,now){
 if(g.mode!=='challenge')return;const a=dailyState(s,now).challenge;if(a?.id===g.challengeId&&a.status==='active')a.stats={captures:g.stats.captures,checks:g.stats.checks,castles:g.stats.castles,promotions:g.stats.promotions};
}
export function startSpar(s,level,color,seed,now=Date.now()){
 if(!Number.isInteger(level)||level<1||level>5||!['w','b'].includes(color)||typeof seed!=='string'||seed.length<1||seed.length>40)return false;
 if(s.game?.status==='playing'&&s.game.mode==='challenge'&&activeAttempt(s,now))return false;
 abandonCurrent(s);s.game=makeGame(s,'spar',level,color,seed,now);trace(s,'spar',[level,color,seed,now]);return true;
}
const activeAttempt=(s,now)=>{const a=dailyState(s,now).challenge;return a?.status==='active'?a:null};
export function challengeReadiness(s,planId){
 const plan=CHALLENGES.find(p=>p.id===planId)||CHALLENGES[0];
 const checks=plan.requires.map(([type])=>{const g=gearPower(s,type),ok=g.power>0;return {type,ok,label:`${TYPE_NAMES[type]}已就位`,reason:ok?`已装备：${g.name}`:`未装备：购买${TIERS[0]}${TYPE_NAMES[type]}，或装备同类 NFT`};});
 return {plan,checks,ready:checks.every(c=>c.ok)};
}
function launchChallengeGame(s,now){
 const a=s.daily.challenge,plan=a.planSnapshot;abandonCurrent(s);
 s.game=makeGame(s,'challenge',plan.level,'w',a.id,now);s.game.challengeId=a.id;
}
export function startDailyChallenge(s,id,now=Date.now()){
 const view=challengeView(s,now);if(view.plan.id!==id||!challengeReadiness(s,id).ready||!beginChallenge(s,id,now,false))return false;
 launchChallengeGame(s,now);trace(s,'start',[id,now,s.chainAttempt?.nonce||0,false]);return true;
}
export function retryDailyChallenge(s,now=Date.now()){
 const a=dailyState(s,now).challenge;if(!a||!RETRYABLE.includes(a.status)||!challengeReadiness(s,a.planId).ready||!retryChallenge(s,now))return false;
 launchChallengeGame(s,now);trace(s,'start',[a.planId,now,s.chainAttempt?.nonce||0,true]);return true;
}
export function syncGame(s,now=Date.now()){
 const g=s.game;if(!g||g.status!=='playing'||g.mode!=='challenge')return false;
 const a=dailyState(s,now).challenge;if(a?.id===g.challengeId&&a.status==='active')return false;
 g.status='expired';g.reason='timeout';return true;
}
function finish(s,now,kind,reason){
 const g=s.game;if(!g||g.status!=='playing')return false;
 const chess=chessOf(g);g.stats=statsOf(chess,g.color);g.status=kind==='win'?'won':kind==='draw'?'draw':'lost';g.reason=reason;
 recordCareerGame(s,kind,g.stats);
 const level=g.level,base=kind==='win'?20+level*10:kind==='draw'?12+level*4:6+level*2;
 const research=5*researchRank(s,'economy'),xpPercent=100+bonusPercent(s,'academy')+research;
 const xp=Math.floor((base+g.stats.captures*2+g.stats.checks*3)*xpPercent/100);
 let coins=0;if(g.mode==='spar'){const reward=kind==='win'?SPAR_COINS[level]:kind==='draw'?Math.floor(SPAR_COINS[level]*.4):0;coins=Math.floor(reward*(100+bonusPercent(s,'treasury')+research)/100);}
 const stars=kind==='win'?level*10:0;
 s.coins+=coins;s.stars+=stars;awardExperience(s,xp);g.payout={coins,xp,stars};
 if(g.mode==='challenge')finishChallengeGame(s,g.challengeId,{won:kind==='win',stats:g.stats},now);
 return true;
}
function applyOutcome(s,now){
 const g=s.game,chess=chessOf(g),status=chess.status();g.stats=statsOf(chess,g.color);syncAttempt(s,g,now);
 if(!status.over)return;
 const mine=colorValue(g.color);
 finish(s,now,status.winner===0?'draw':status.winner===mine?'win':'loss',status.result);
}
export function playerMove(s,uci,now=Date.now()){
 const g=s.game;if(!g||g.status!=='playing'||typeof uci!=='string')return null;
 if(syncGame(s,now))return null;
 const chess=chessOf(g);if(chess.turn!==colorValue(g.color))return null;
 const record=chess.move(uci);if(!record)return null;
 g.moves.push(uci);applyOutcome(s,now);trace(s,'move',[uci,now]);return record;
}
export function aiReply(s,now=Date.now(),uci=null){
 const g=s.game;if(!g||g.status!=='playing'||syncGame(s,now))return null;
 const chess=chessOf(g);if(chess.turn===colorValue(g.color))return null;
 const choice=uci||pickMove(chess,{level:g.level,seed:g.seed});if(!choice)return null;
 const record=chess.move(choice);if(!record)return null;
 g.moves.push(choice);applyOutcome(s,now);return record;
}
export function undoMove(s,now=Date.now()){
 const g=s.game;if(!g||g.status!=='playing'||g.undos.used>=g.undos.max||syncGame(s,now))return false;
 const chess=chessOf(g);if(chess.turn!==colorValue(g.color)||chess.history.length<2)return false;
 const last=chess.history[chess.history.length-1];if(last.color===g.color)return false;
 chess.undo();chess.undo();g.moves.length-=2;g.undos.used++;g.stats=statsOf(chess,g.color);syncAttempt(s,g,now);trace(s,'undo',[now]);return true;
}
export function useHint(s){const g=s.game;if(!g||g.status!=='playing'||g.hints.used>=g.hints.max)return false;g.hints.used++;return true;}
export function resignGame(s,now=Date.now()){
 const g=s.game;if(!g||g.status!=='playing'||syncGame(s,now))return false;
 g.stats=statsOf(chessOf(g),g.color);finish(s,now,'loss','resign');trace(s,'resign',[now]);return true;
}

export function rewardQuote(s,now=Date.now()){
 const plan=challengePlan(s,now),v=villageState(s),bonuses=QUESTS.filter(q=>!s.questsClaimed.includes(q.id)&&(v[q.metric]||0)>=q.target);
 return {plan,base:plan.reward,bonuses,total:plan.reward+bonuses.reduce((n,q)=>n+q.reward,0)};
}
export function claimReward(s,now=Date.now()){
 const quote=rewardQuote(s,now);if(!claimDailyReward(s,now))return false;
 for(const q of quote.bonuses){s.token+=q.reward;s.questsClaimed.push(q.id);}
 trace(s,'claim',[now]);return true;
}

export function listAsset(s,id,price){
 const a=s.assets.find(a=>a.id===id);
 if(!a||equippedSlot(s,id)||!Number.isSafeInteger(price)||price<1||price>1000000)return false;
 a.listingPrice=price;return true;
}
export function transferListing(accounts,buyerId,sellerId,id,expectedPrice){
 const buyer=accounts[buyerId],seller=accounts[sellerId],a=seller?.assets.find(x=>x.id===id);
 if(!buyer||!seller||buyerId===sellerId||!a||!Number.isSafeInteger(a.listingPrice)||a.listingPrice<=0||a.listingPrice!==expectedPrice||buyer.token<expectedPrice||buyer.assets.some(x=>x.id===id)||equippedSlot(seller,id))return false;
 buyer.token-=expectedPrice;seller.token+=expectedPrice;seller.assets=seller.assets.filter(x=>x.id!==id);
 const moved={...a};delete moved.listingPrice;buyer.assets.push(moved);return true;
}
