import {buyOrdinary,startDailyChallenge,retryDailyChallenge,challengeView,playerMove,aiReply,aiToMove,playerTurn,chessOf,CHALLENGES} from '../../dist/rules.mjs';
import {pickMove} from '../../dist/chess.mjs';
import {dailyState} from '../../dist/daily-challenge.mjs';
export const STAGE_TEST_TIME=Date.parse('2030-05-12T10:00:00+08:00');
export function prepareStage(s,stage,now){
  const plan=CHALLENGES[stage-1];
  for(const [type] of plan.requires)if(!buyOrdinary(s,type,1,now))throw Error(`Cannot afford ${type}`);
  dailyState(s,now).stageClaims=CHALLENGES.slice(0,stage-1).map(p=>({stage:p.stage,planId:p.id,reward:p.reward}));
  return {now:now+1000,plan};
}
export function runStage(s,startNow,{step=3000,botLevel=4}={}){
  const plan=CHALLENGES[dailyState(s,startNow).stageClaims.length];
  if(!startDailyChallenge(s,plan.id,startNow))throw Error('Challenge did not start');
  let now=startNow;
  for(let attempt=0;attempt<6;attempt++){
    let guard=0;
    while(s.game.status==='playing'&&guard++<400){
      if(playerTurn(s)){now+=step;const uci=pickMove(chessOf(s.game),{level:botLevel,seed:`bot-${attempt}-${guard}`});if(!playerMove(s,uci,now))throw Error(`Bot played illegal move ${uci}`);}
      if(aiToMove(s))aiReply(s,now);
    }
    if(challengeView(s,now).status==='completed')break;
    now+=1000;if(!retryDailyChallenge(s,now))throw Error('Retry did not start');
  }
  return {now,game:s.game};
}
