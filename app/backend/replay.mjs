import {newChessAccount,CATALOG_BY_ID,CHALLENGES,QUESTS,buyOrdinary,sellOrdinary,equipAsset,unequipType,startSpar,startDailyChallenge,retryDailyChallenge,playerMove,aiReply,aiToMove,undoMove,resignGame,claimReward,challengeView,rewardQuote} from '../dist/rules.mjs';
import {buyResearch,claimAchievement} from '../dist/village.mjs';
import {today} from '../dist/daily-challenge.mjs';
import {keccak256,toUtf8Bytes} from 'ethers';

export class ProofError extends Error {}
const fail=message=>{throw new ProofError(message);};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const TIME_ARG={buy:2,sell:1,equip:1,unequip:1,spar:3,move:1,undo:0,resign:0,start:1,claim:0};
export const careerDigest=village=>keccak256(toUtf8Bytes(JSON.stringify(village)));
export function replayGame({player,proof,ownedAssets,claimedStages=0,questMask=0,attempt,now=Date.now(),initialCareer=null,forReward=false}){
  if(proof?.version!==1||!proof.initial||!Array.isArray(proof.events)||proof.events.length>14000)fail('Invalid or oversized game trace. Start a fresh round.');
  const initial=proof.initial;
  if(typeof initial.roundId!=='string'||initial.roundId.length>160||!integer(initial.serial,1,1000000)||!integer(initial.createdAt,1,now+5000)||!integer(initial.claimedStages,0,5)||initial.claimedStages>claimedStages||!Array.isArray(initial.assets)||initial.assets.length>250)fail('Invalid round header.');
  const allowed=new Map(ownedAssets.map(a=>[a.id,a]));
  function asset(id,modelId){const real=allowed.get(id);if(!real||real.modelId!==modelId||!CATALOG_BY_ID[modelId])fail('A used NFT is no longer owned by this wallet. Start a new round before claiming.');return {id,modelId,enabled:true,...(real.listingPrice?{listingPrice:real.listingPrice}:{})};}
  const s=newChessAccount(player,initial.createdAt);s.token=0;s.roundSerial=initial.serial;s.round.id=initial.roundId;s.round.serial=initial.serial;
  if(initialCareer)s.village=structuredClone(initialCareer);
  const ids=new Set();s.assets=initial.assets.map(a=>{if(ids.has(a.id))fail('Duplicate NFT.');ids.add(a.id);return asset(a.id,a.modelId);});
  s.daily={version:2,date:today(initial.createdAt),deliveries:0,claimed:false,stageClaims:CHALLENGES.slice(0,initial.claimedStages).map(p=>({stage:p.stage,planId:p.id,reward:p.reward})),challenge:null,attempts:0};
  s.questsClaimed=QUESTS.filter((_,i)=>(questMask&(1<<i))!==0).map(q=>q.id);
  let lastTime=initial.createdAt,latestNonce=0;
  for(const event of proof.events){
    if(!event||typeof event.op!=='string'||!Array.isArray(event.args)||event.args.length>5)fail('Malformed action.');
    const a=event.args;let ok=true;
    if(event.op in TIME_ARG){const time=a[TIME_ARG[event.op]];if(!integer(time,lastTime,now+5000))fail('Invalid game clock.');lastTime=time;}
    switch(event.op){
      case 'buy':ok=buyOrdinary(s,a[0],a[1],a[2]);break;
      case 'sell':ok=sellOrdinary(s,a[0],a[1]);break;
      case 'equip':ok=equipAsset(s,a[0],a[1]);break;
      case 'unequip':ok=unequipType(s,a[0],a[1]);break;
      case 'asset':{if(ids.has(a[0]))fail('Duplicate NFT import.');ids.add(a[0]);s.assets.push(asset(a[0],a[1]));break;}
      case 'spar':ok=startSpar(s,a[0],a[1],a[2],a[3]);if(ok&&aiToMove(s))ok=!!aiReply(s,a[3]);break;
      case 'move':ok=!!playerMove(s,a[0],a[1]);if(ok&&aiToMove(s))ok=!!aiReply(s,a[1]);break;
      case 'undo':ok=undoMove(s,a[0]);break;
      case 'resign':ok=resignGame(s,a[0]);break;
      case 'start':{
        if(!integer(a[2],1,Number.MAX_SAFE_INTEGER))fail('Invalid challenge nonce.');
        latestNonce=a[2];s.chainAttempt={nonce:a[2]};ok=a[3]?retryDailyChallenge(s,a[1]):startDailyChallenge(s,a[0],a[1]);
        if(ok&&attempt&&a[2]===attempt.nonce){
          if(a[1]<attempt.startedAt*1000-5000||a[1]>attempt.startedAt*1000+120000||s.daily.challenge.stage!==attempt.stage)fail('Challenge does not match the chain attempt.');
          s.daily.challenge.endsAt=Math.min(s.daily.challenge.endsAt,attempt.endsAt*1000);
        }
        break;
      }
      case 'claim':ok=claimReward(s,a[0]);break;
      case 'research':ok=buyResearch(s,a[0]);break;
      case 'achievement':ok=claimAchievement(s,a[0]);break;
      default:fail('Unsupported action in the game trace.');
    }
    if(!ok)fail(`The ${event.op} action is not valid for this round.`);
  }
  if(forReward){
    const view=challengeView(s,lastTime),completedAt=s.daily.challenge?.completedAt;
    if(!attempt||latestNonce!==attempt.nonce||view.status!=='completed'||view.stage!==attempt.stage||keccak256(toUtf8Bytes(initial.roundId))!==attempt.roundId||!completedAt||completedAt>attempt.endsAt*1000||completedAt<attempt.startedAt*1000-5000||completedAt>now+5000)fail('Replay has not completed the active on-chain challenge.');
    const quote=rewardQuote(s,lastTime),bonusMask=quote.bonuses.reduce((mask,q)=>mask|(1<<QUESTS.findIndex(x=>x.id===q.id)),0)&~questMask;
    return {state:s,completedAt:Math.floor(completedAt/1000),bonusMask,careerHash:careerDigest(s.village)};
  }
  return {state:s,careerHash:careerDigest(s.village)};
}
