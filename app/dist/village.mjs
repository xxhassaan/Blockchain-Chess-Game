import {trace} from './trace.mjs';
export const LEVEL_XP=[0,60,160,320,600,1000,1600,2400,3600,5200];
export const RESEARCH=[
  {id:'tactics',icon:'♞',zh:'战术训练',en:'Tactics training',description:['每级每局多 1 次教练提示，最多 3 级。','Each rank grants 1 extra coach hint per game, up to 3 ranks.']},
  {id:'endgame',icon:'♚',zh:'残局研究',en:'Endgame study',description:['1 级与 3 级各让每局多 1 次悔棋。','Ranks 1 and 3 each grant 1 extra undo per game.']},
  {id:'economy',icon:'🏛',zh:'棋社经营',en:'Club management',description:['每级让对弈棋币与经验增加 5%，最多 15%。','Each rank adds 5% to sparring coins and XP, up to 15%.']}
];
export const ACHIEVEMENTS=[
  {id:'first-win',icon:'🏁',name:'首战告捷',desc:'赢下 1 局对弈',metric:'wins',target:1,xp:30,coins:100},
  {id:'five-wins',icon:'🥇',name:'常胜棋手',desc:'累计赢下 5 局',metric:'wins',target:5,xp:80,coins:200},
  {id:'twenty-wins',icon:'🏆',name:'棋坛名将',desc:'累计赢下 20 局',metric:'wins',target:20,xp:240,coins:500},
  {id:'captures-10',icon:'⚔',name:'猎手之眼',desc:'累计吃子 10 枚',metric:'captures',target:10,xp:40,coins:120},
  {id:'captures-60',icon:'🛡',name:'沙场老将',desc:'累计吃子 60 枚',metric:'captures',target:60,xp:140,coins:320},
  {id:'checks-10',icon:'♚',name:'步步紧逼',desc:'累计将军 10 次',metric:'checks',target:10,xp:50,coins:150},
  {id:'castles-5',icon:'🏰',name:'稳固王城',desc:'累计王车易位 5 次',metric:'castles',target:5,xp:50,coins:150},
  {id:'promotions-3',icon:'♛',name:'小兵立功',desc:'累计升变 3 次',metric:'promotions',target:3,xp:90,coins:220}
];
const finite=value=>Number.isSafeInteger(value)&&value>=0?value:0;
export function villageState(s){
  const v=s.village??={};
  v.xp??=0;v.points??=0;v.awardedLevel??=1;v.research??={};v.claimed??=[];
  for(const key of ['games','wins','losses','draws','captures','checks','castles','promotions'])v[key]??=0;
  return v;
}
export const careerLevel=s=>Math.max(1,LEVEL_XP.filter(n=>n<=finite(s.village?.xp)).length);
export const researchRank=(s,id)=>Math.min(3,finite(s.village?.research?.[id]));
export function awardExperience(s,amount){
  if(!Number.isSafeInteger(amount)||amount<=0)return false;
  const v=villageState(s);v.xp+=amount;
  const level=careerLevel(s);if(level>v.awardedLevel){v.points+=(level-v.awardedLevel)*2;v.awardedLevel=level;}
  return true;
}
export function recordCareerGame(s,result,stats){
  const v=villageState(s);v.games++;
  if(result==='win')v.wins++;else if(result==='draw')v.draws++;else v.losses++;
  for(const key of ['captures','checks','castles','promotions'])v[key]+=finite(stats[key]);
}
export function researchQuote(s,id){
  const model=RESEARCH.find(r=>r.id===id),rank=researchRank(s,id),level=careerLevel(s),cost=rank+1,requiredLevel=rank+2;
  return {model,rank,cost,requiredLevel,allowed:!!model&&rank<3&&level>=requiredLevel&&(s.village?.points||0)>=cost};
}
export function buyResearch(s,id){
  const q=researchQuote(s,id);if(!q.allowed)return false;
  const v=villageState(s);v.points-=q.cost;v.research[id]=q.rank+1;trace(s,'research',[id]);return true;
}
export function achievementRows(s){
  const v=villageState(s);
  return ACHIEVEMENTS.map(a=>({...a,value:Math.min(a.target,finite(v[a.metric])),claimed:v.claimed.includes(a.id),ready:finite(v[a.metric])>=a.target&&!v.claimed.includes(a.id)}));
}
export function claimAchievement(s,id){
  const row=achievementRows(s).find(a=>a.id===id);if(!row?.ready)return false;
  const v=villageState(s);v.claimed.push(id);s.coins+=row.coins;awardExperience(s,row.xp);trace(s,'achievement',[id]);return true;
}
