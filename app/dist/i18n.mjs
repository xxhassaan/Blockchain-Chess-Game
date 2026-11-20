import {ENGLISH} from './translations.mjs';
export const LANGUAGE_KEY='chess-realm-language';
export const LANGUAGES=['zh-CN','en'];
export const normalizeLanguage=value=>value==='en'?'en':'zh-CN';
const han=/\p{Script=Han}/u;
const escaped=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const keys=Object.keys(ENGLISH).filter(k=>k.length>1).sort((a,b)=>b.length-a.length),vocabulary=new RegExp(keys.length?keys.map(escaped).join('|'):'(?!)','gu');
const cache=new Map();
const patterns=[
 [/^每局可请求 (\d+) 次教练提示，提示搜索第 (\d+) 档$/,(_,n,t)=>`${n} coach hint${n==1?'':'s'} per game, search tier ${t}`],
 [/^每局可悔棋 (\d+) 次，撤回己方上一步与对手应对$/,(_,n)=>`${n} undo${n==1?'':'s'} per game, taking back your last move and the reply`],
 [/^对弈棋币奖励 ＋(\d+)%$/,(_,n)=>`+${n}% sparring coins`],
 [/^对弈经验奖励 ＋(\d+)%$/,(_,n)=>`+${n}% sparring XP`],
 [/^(.+) · (每局可请求 .+|每局可悔棋 .+|对弈棋币奖励 .+|对弈经验奖励 .+|标出.+|专属.+|每局额外.+)$/,(_,name,effect)=>`${en(name)} · ${en(effect)}`],
 [/^已装备：(.+)$/,(_,n)=>`Equipped: ${en(n)}`],
 [/^未装备：购买(.+)，或装备同类 NFT$/,(_,n)=>`Not equipped: buy ${en(n)}, or equip a matching NFT`],
 [/^(.+)已就位$/,(_,n)=>`${en(n)} ready`],
 [/^累计吃掉 (\d+) 枚棋子$/,(_,n)=>`Capture ${n} pieces in total`],
 [/^累计将军 (\d+) 次$/,(_,n)=>`Give check ${n} times in total`],
 [/^完成 (\d+) 次王车易位$/,(_,n)=>`Castle ${n} time${n==1?'':'s'}`],
 [/^累计吃子 (\d+) 枚$/,(_,n)=>`Capture ${n} pieces in total`],
 [/^累计获胜 (\d+) 局$/,(_,n)=>`Win ${n} games in total`],
 [/^累计赢下 (\d+) 局$/,(_,n)=>`Win ${n} games in total`],
 [/^累计王车易位 (\d+) 次$/,(_,n)=>`Castle ${n} times in total`],
 [/^累计升变 (\d+) 次$/,(_,n)=>`Promote pawns ${n} times in total`],
 [/^这轮已结算过奖励。新一轮后可挑战今日第 (\d+) 阶段，已经领到的 CRN 会保留。$/,(_,n)=>`This round's reward is settled. Start a new round to take on today's stage ${n}; CRN you have claimed is kept.`],
 [/^今天剩余时间不足以完整挑战本阶段（需 (\d+) 分钟），北京时间 00:00 后可开启新一天的阶段。$/,(_,n)=>`Not enough time is left today for this stage (${n} min needed). A new day's stages open after 00:00 Beijing time.`],
 [/^第 (\d+) 阶段 · (.+)$/,(_,n,name)=>`Stage ${n} · ${en(name)}`],
 [/^对弈 · (.+)$/,(_,n)=>`Sparring · ${en(n)}`],
 [/^今日已领 (\d+) \/ (\d+) 阶段 · 基础奖励 (\d+) CRN$/,(_,n,t,r)=>`Claimed ${n} / ${t} stages today · ${r} CRN base rewards`],
 [/^第 (\d+) 次尝试 · 剩余时间$/,(_,n)=>`Attempt ${n} · Time left`],
 [/^对手：(.+?)，限时 (\d+) 分钟。装备就位，点击查看任务并开始。$/,(_,o,m)=>`Opponent: ${en(o)}, ${m} minute limit. Once your gear is ready, view the task and start.`],
 [/^对手：(.+?) · 限时 (\d+) 分钟 · 奖励 (\d+) CRN$/,(_,o,m,r)=>`Opponent: ${en(o)} · ${m} minute limit · ${r} CRN reward`],
 [/^领取第 (\d+) 阶段 · (\d+) CRN$/,(_,n,r)=>`Claim stage ${n} · ${r} CRN`],
 [/^(\d+) 手$/,(_,n)=>`${n} move${n==1?'':'s'}`],
 [/^(\d+) 分钟$/,(_,n)=>`${n} min`],
 [/^(\d{2}:\d{2}:\d{2}) 后重置$/,(_,t)=>`Resets in ${t}`],
 [/^(\d+) 阶段 · 基础奖励$/,(_,n)=>`${n} stages · base reward`],
 [/^(\d+) · (.+)$/,(_,n,name)=>`${n} · ${en(name)}`],
 [/^第 (\d+) 级$/,(_,n)=>`Level ${n}`],
 [/^下一级 (\d+) XP$/,(_,n)=>`Next level at ${n} XP`],
 [/^研究点 (\d+)$/,(_,n)=>`Research points ${n}`],
 [/^研究 · 需 (\d+) 点$/,(_,n)=>`Research · ${n} pt`],
 [/^领取 ◈ (\d+)$/,(_,n)=>`Claim ◈ ${n}`],
 [/^出售普通装备 · 返还 ◈ (\d+)$/,(_,n)=>`Sell standard gear · refund ◈ ${n}`],
 [/^◈ ([\d,]+) 棋币$/,(_,n)=>`◈ ${n} coins`],
 [/^沿用装备 · 花费 ◈ (\d+)$/,(_,n)=>`Reuse gear · cost ◈ ${n}`],
 [/^每一笔新的 CRN 奖励都需要一轮未领奖的新局。已有的 CRN、NFT、成长、已领阶段与今日进度都会保留；棋币重置为 ([\d,]+)，普通装备清空，NFT 回到背包。$/,(_,n)=>`Every new CRN reward needs a fresh, unclaimed round. Your CRN, NFTs, career, claimed stages and daily progress are kept. Coins reset to ${n}, standard gear is cleared and NFTs return to your bag.`],
 [/^新一轮已开始，获得 ([\d,]+) 棋币。$/,(_,n)=>`New round started with ${n} coins.`],
 [/^已切换到棋手 (\w+)，显示该账户的棋局、资产与余额。$/,(_,n)=>`Switched to player ${n}. Showing that account's games, assets and balance.`],
 [/^棋手 (\w+)$/,(_,n)=>`Player ${n}`],
 [/^体验棋手 (\w+) ↗$/,(_,n)=>`Demo player ${n} ↗`],
 [/^购买成功，(.+) 已进入我的 NFT。$/,(_,n)=>`Purchase complete. ${en(n)} is now in My NFTs.`],
 [/^还差 (\d+) CRN$/,(_,n)=>`${n} CRN short`],
 [/^(.+)已购置。$/,(_,n)=>`${en(n)} purchased.`],
 [/^(.+)已出售，＋(\d+) 棋币已到账。$/,(_,n,c)=>`${en(n)} sold. +${c} coins received.`],
 [/^第 (\d+) 阶段奖励已到账：＋(\d+) CRN。开启新一轮后可挑战下一阶段。$/,(_,n,r)=>`Stage ${n} reward received: +${r} CRN. Start a new round to take on the next stage.`],
 [/^(白方|黑方) · Lv (\d+)$/,(_,s,l)=>`${s==='白方'?'White':'Black'} · Lv ${l}`],
 [/^STAGE (\d+) · (.+)$/,(_,n,d)=>`STAGE ${n} · ${en(d)}`],
];
function en(source){
 if(!han.test(source))return source;
 const core=source.trim();
 if(Object.hasOwn(ENGLISH,core))return source.replace(core,()=>ENGLISH[core]);
 for(const [pattern,format]of patterns){const match=core.match(pattern);if(match)return source.replace(core,()=>format(...match))}
 const decoration=core.match(/^([^\p{L}\p{N}]+)([\s\S]+)$/u);
 if(decoration)return source.replace(core,()=>decoration[1]+en(decoration[2]));
 return source.replace(vocabulary,key=>ENGLISH[key]).replace(/，/g,', ').replace(/。/g,'. ').replace(/；/g,'; ').replace(/：/g,': ').replace(/（/g,' (').replace(/）/g,')').replace(/、/g,', ');
}
export function translate(text,language='en'){
 const source=String(text);if(normalizeLanguage(language)!=='en'||!han.test(source))return source;
 if(cache.has(source))return cache.get(source);
 const result=en(source);if(cache.size>5000)cache.clear();cache.set(source,result);return result;
}
export const searchMatches=(query,...values)=>{const q=String(query).trim().toLowerCase();return !q||values.some(value=>[String(value??''),translate(value??'','en')].some(text=>text.toLowerCase().includes(q)))};
