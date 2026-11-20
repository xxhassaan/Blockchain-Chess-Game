const win=()=>({kind:'win',target:1,label:'将死对手，赢下本局'});
const captures=target=>({kind:'captures',target,label:`累计吃掉 ${target} 枚棋子`});
const checks=target=>({kind:'checks',target,label:`累计将军 ${target} 次`});
const castles=target=>({kind:'castles',target,label:`完成 ${target} 次王车易位`});
export const CHALLENGES=[
 {id:'pawn-rush',stage:1,name:'兵卒初阵',difficulty:'起步',seconds:300,reward:24,level:1,requires:[['coach']],goals:[win(),captures(3)],tip:'对手是见习棋手，落子随意。先出中兵和马，抓住对手送上门的棋子，再用后和车合围将死。'},
 {id:'knight-trail',stage:2,name:'骑士远征',difficulty:'熟练',seconds:420,reward:32,level:2,requires:[['coach']],goals:[win(),captures(5),castles(1)],tip:'尽早出动马和象并完成王车易位；对手只看一步，留意双击和闪击。'},
 {id:'bishop-pact',stage:3,name:'主教协奏',difficulty:'协作',seconds:540,reward:44,level:3,requires:[['coach'],['rewind']],goals:[win(),captures(6),checks(2)],tip:'对手会看到简单的吃子陷阱。悔棋沙漏可以撤回失误，教练提示用在关键的局面。'},
 {id:'rook-siege',stage:4,name:'城堡围攻',difficulty:'综合',seconds:660,reward:60,level:4,requires:[['coach'],['rewind'],['vision']],goals:[win(),captures(7),castles(1)],tip:'对手能算三步。战场视野会标出被攻击的棋子，先保护再进攻，用车占据开放线。'},
 {id:'royal-gambit',stage:5,name:'王者棋局',difficulty:'棋坛高手',seconds:900,reward:80,level:5,requires:[['coach'],['rewind'],['vision']],goals:[win(),captures(8),checks(3),castles(1)],tip:'大师对手会算四步并看清兑子。保留教练提示给中局，装备 NFT 可以多几次提示与悔棋。'}
];
const dayFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
export const today=(now=Date.now())=>dayFormatter.format(new Date(now));
export const dayEnd=now=>new Date(`${today(now)}T00:00:00+08:00`).getTime()+86400000;
export const RETRYABLE=['active','expired','failed'];
const currentRound=(s,a)=>!!s.round&&!s.round.rewardClaimed&&(!a||a.roundId===s.round.id);
function clock(s,now){s.challengeClock=Math.max(s.challengeClock||0,now);return s.challengeClock}
const nextStage=d=>Math.min(CHALLENGES.length,d.stageClaims.length+1);
const attemptPlan=a=>a?.planSnapshot||CHALLENGES.find(p=>p.id===a?.planId);
export function dailyState(s,now=Date.now()){
 now=clock(s,now);const date=today(now);
 if(!s.daily||s.daily.date!==date)s.daily={version:2,date,deliveries:0,claimed:false,stageClaims:[],challenge:null,attempts:0};
 const d=s.daily;d.stageClaims??=[];d.attempts??=d.challenge?1:0;d.claimed=d.stageClaims.length>=CHALLENGES.length;
 d.planId=CHALLENGES[nextStage(d)-1].id;
 const a=d.challenge;if(a?.status==='active'&&now>=a.endsAt)a.status='expired';
 return d;
}
export const challengePlan=(s,now=Date.now())=>{const d=dailyState(s,now);return attemptPlan(d.challenge)||CHALLENGES[nextStage(d)-1]};
export function goalValue(a,goal){if(!a)return 0;return goal.kind==='win'?(a.won?1:0):(a.stats?.[goal.kind]||0)}
export const goalDone=(a,goal)=>goalValue(a,goal)>=goal.target;
export function challengeView(s,now=Date.now()){
 const d=dailyState(s,now),a=d.challenge,plan=challengePlan(s,now);now=clock(s,now);
 const canFitToday=dayEnd(now)-now>=plan.seconds*1000,stage=nextStage(d);
 return {plan,attempt:a,stage,totalStages:CHALLENGES.length,stageClaims:d.stageClaims,earned:d.stageClaims.reduce((n,c)=>n+c.reward,0),
  stages:CHALLENGES.map(p=>({...p,status:d.stageClaims.some(c=>c.stage===p.stage)?'claimed':p.stage===stage?'current':'locked'})),
  canFitToday,retrySeconds:canFitToday?plan.seconds:0,attempts:d.attempts||0,needsRebuild:!d.claimed&&!currentRound(s),
  status:d.claimed?'claimed':a?.status||'ready',
  remaining:a?(a.status==='active'?Math.max(0,Math.ceil((a.endsAt-now)/1000)):a.status==='completed'?Math.max(0,Math.ceil((a.endsAt-a.completedAt)/1000)):0):plan.seconds,
  elapsed:a?Math.max(0,Math.ceil(((a.completedAt??Math.min(now,a.endsAt))-a.startedAt)/1000)):0,
  goals:plan.goals.map(g=>({...g,value:goalValue(a,g)}))};
}
export function beginChallenge(s,id,now=Date.now(),retry=false){
 const d=dailyState(s,now),unfinished=d.challenge&&RETRYABLE.includes(d.challenge.status),plan=retry&&unfinished?attemptPlan(d.challenge):CHALLENGES[nextStage(d)-1];now=clock(s,now);
 if(!plan||id!==plan.id||d.claimed||(d.challenge&&!(retry&&unfinished))||!currentRound(s)||dayEnd(now)-now<plan.seconds*1000)return false;
 d.attempts=(d.attempts||0)+1;
 d.challenge={id:`${s.accountId||'local'}:${d.date}:stage-${nextStage(d)}:${now}:${d.attempts}`,stage:nextStage(d),planId:id,planSnapshot:structuredClone(plan),roundId:s.round.id,startedAt:now,endsAt:now+plan.seconds*1000,status:'active',won:false,stats:{captures:0,checks:0,castles:0,promotions:0}};
 return true;
}
export function retryChallenge(s,now=Date.now()){const d=dailyState(s,now);if(!d.challenge||!RETRYABLE.includes(d.challenge.status))return false;return beginChallenge(s,d.challenge.planId,now,true)}
export function activeChallenge(s,now=Date.now()){const d=dailyState(s,now);return d.challenge?.status==='active'&&d.challenge.stage===nextStage(d)&&currentRound(s,d.challenge)?d.challenge:null}
export function finishChallengeGame(s,attemptId,{won,stats},now=Date.now()){
 const a=dailyState(s,now).challenge;if(!a||a.status!=='active'||a.id!==attemptId)return false;
 a.stats={captures:stats.captures,checks:stats.checks,castles:stats.castles,promotions:stats.promotions};a.won=!!won;
 if(attemptPlan(a).goals.every(g=>goalDone(a,g))){a.status='completed';a.completedAt=clock(s,now);}else a.status='failed';
 return true;
}
export function dailyCleared(s,now=Date.now()){const d=dailyState(s,now);return d.stageClaims.length>0||d.challenge?.status==='completed'}
export function claimDailyReward(s,now=Date.now()){
 const d=dailyState(s,now),a=d.challenge;if(d.claimed||a?.status!=='completed'||a.stage!==nextStage(d)||!currentRound(s,a))return false;
 const plan=attemptPlan(a);s.token+=plan.reward;d.stageClaims.push({stage:a.stage,planId:plan.id,reward:plan.reward,claimedAt:clock(s,now),roundId:a.roundId,attemptId:a.id});
 d.challenge=null;d.claimed=d.stageClaims.length===CHALLENGES.length;d.planId=CHALLENGES[nextStage(d)-1].id;s.round.rewardClaimed=true;return true;
}
