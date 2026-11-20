import {mountChainWallet,WORLD_KEY} from './chain-wallet.mjs';
import {domUpdates as dom} from './dom-updates.mjs';
import {createLanguageUI} from './locale-ui.mjs';
import {translate,searchMatches} from './i18n.mjs';
import {createChessAudio} from './chess-audio.mjs';
import {challengeEntry} from './challenge-entry.mjs';
import {CURRENCY} from './economy.mjs';
import {assetArt} from './asset-art.mjs';
import {pieceSvg,BOARD_SKINS,SKIN_NAMES} from './pieces.mjs';
import {Chess,LEVELS,pickMove,coachMove,squareName,squareIndex} from './chess.mjs';
import {CATALOG,CATALOG_BY_ID,ORDINARY_CATALOG,TIERS,TYPE_NAMES,TYPE_ICONS,SLOTS,ORDINARY_TYPES,SPAR_COINS,START_COINS,QUESTS,CHALLENGES,newChessAccount,normalizeState,restartRound,setupQuote,mint,gearPower,ordinaryItem,buyOrdinary,sellOrdinary,sellQuote,equipAsset,unequipType,equippedSlot,skinOf,effectText,summaryText,startSpar,startDailyChallenge,retryDailyChallenge,playerMove,aiReply,aiToMove,playerTurn,undoMove,resignGame,useHint,syncGame,chessOf,statsOf,listAsset,transferListing,rewardQuote,claimReward,challengeView,challengeReadiness,loadout} from './rules.mjs';
import {careerLevel,LEVEL_XP,RESEARCH,ACHIEVEMENTS,villageState,researchQuote,buyResearch,achievementRows,claimAchievement,researchRank} from './village.mjs';
import {trace} from './trace.mjs';

let activeSaveKey=WORLD_KEY;
const $=s=>document.querySelector(s),languageUI=createLanguageUI();
const localize=value=>translate(value,languageUI.getLanguage());
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const clock=sec=>{sec=Math.max(0,Math.floor(sec));return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`};
const PIECE_NAMES={p:'兵',n:'马',b:'象',r:'车',q:'后',k:'王'},PIECE_VALUE={p:1,n:3,b:3,r:5,q:9,k:0};

let world;try{world=JSON.parse(localStorage.getItem(WORLD_KEY))}catch{}
if(!world?.accounts?.A||!world?.accounts?.B){
 const a=newChessAccount('A'),b=newChessAccount('B');
 mint(a,'coach-1');mint(a,'pieces-1');
 const rewind=mint(b,'rewind-1'),vision=mint(b,'vision-1');rewind.listingPrice=40;vision.listingPrice=60;
 world={active:'A',accounts:{A:a,B:b},activity:[],initializedAt:new Date().toISOString()};
}
for(const [id,account] of Object.entries(world.accounts)){account.accountId=id;normalizeState(account);}
if(!world.accounts[world.active])world.active='A';
let state=world.accounts[world.active];
world.activity??=[];

const engine=(()=>{
 let worker=null,seq=0;const pending=new Map();
 try{
  worker=new Worker('engine-worker.mjs',{type:'module'});
  worker.onmessage=e=>{const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.result);};
  worker.onerror=()=>{worker=null;for(const [,p] of pending)p.reject(Error('worker'));pending.clear();};
 }catch{worker=null;}
 const local=job=>{const chess=new Chess();for(const m of job.moves)chess.move(m);return job.kind==='hint'?coachMove(chess,job.tier):pickMove(chess,{level:job.level,seed:job.seed});};
 return {run(job){
  if(!worker)return new Promise(resolve=>setTimeout(()=>resolve(local(job)),20));
  return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});worker.postMessage({id,...job});}).catch(()=>local(job));
 }};
})();

let flipped=false,selected=null,targets=new Map(),hint=null,thinking=false,bannerDismissed=null,pendingPromotion=null,drag=null,tab='challenge',marketActive=false;
let marketView='catalog',marketFilters={q:'',type:'all',tier:'all',min:'',max:'',sort:'price-low'},saveTimer=null,toastTimer=null,lastGameId=null,lastPlies=0,sparSetup={level:1,color:'w'},viewRevision=0,chainWallet;
const pieceEls=new Map(),audio=createChessAudio(()=>state.preferences);

function save(defer=false){
 clearTimeout(saveTimer);
 const write=()=>{try{localStorage.setItem(activeSaveKey,JSON.stringify(world))}catch{}};
 if(defer)saveTimer=setTimeout(write,400);else write();
}
function toast(message){dom.text($('#toast'),message);$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function openModal(html){dom.replaceHTML($('#modalcontent'),html);if(!$('#modal').open)$('#modal').showModal();}
const closeModal=()=>{if($('#modal').open)$('#modal').close();};
$('#close').onclick=closeModal;
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))closeModal();});

const game=()=>state.game;
const previewChess=new Chess();
const gameChess=()=>game()?chessOf(game()):previewChess;
const myColor=()=>game()?.color||'w';
const canMove=()=>!!game()&&playerTurn(state)&&!thinking&&!pendingPromotion;
const levelName=level=>LEVELS[level]?.name||'对手';
const sq2view=sq=>{const f=sq.charCodeAt(0)-97,r=Number(sq[1])-1;return flipped?{col:7-f,row:r}:{col:f,row:7-r};};
const view2sq=(col,row)=>flipped?String.fromCharCode(97+7-col)+(row+1):String.fromCharCode(97+col)+(8-row);

function buildBoard(){
 const board=$('#board');board.innerHTML='<div class="squares" id="squares"></div><div class="pieces" id="pieces"></div>';
 const squares=$('#squares');
 for(let i=0;i<64;i++){const el=document.createElement('div');el.className='sq';el.setAttribute('role','gridcell');el.innerHTML='<i class="cr"></i><i class="cf"></i>';squares.append(el);}
}
function renderSquares(){
 const chess=gameChess(),skin=BOARD_SKINS[skinOf(state,'board')]||BOARD_SKINS.classic,g=game(),last=chess?.history.at(-1),vision=g?.status==='playing'?g.vision:0;
 const board=$('#board');board.style.setProperty('--light',skin.light);board.style.setProperty('--dark',skin.dark);board.classList.toggle('coords',!!state.preferences.coords);
 const check=chess?.inCheck()?chess.kingSquare(chess.turn===1?'w':'b'):null,mine=g?.color||'w',enemy=mine==='w'?'b':'w';
 let threatened=new Set(),attacked=new Set(),prey=new Set();
 if(chess&&vision>=1)threatened=new Set(chess.hanging(mine));
 if(chess&&vision>=2)attacked=chess.attackedBy(enemy);
 if(chess&&vision>=3)prey=new Set(chess.hanging(enemy));
 const squares=$('#squares').children;
 for(let i=0;i<64;i++){
  const col=i%8,row=Math.floor(i/8),sq=view2sq(col,row),f=sq.charCodeAt(0)-97,r=Number(sq[1])-1;
  const classes=['sq',(f+r)%2?'light':'dark'];
  if(selected===sq)classes.push('sel');
  if(last&&(last.from===sq||last.to===sq))classes.push('last');
  if(targets.has(sq))classes.push(chess.pieceAt(sq)?'cap':'dot');
  if(check===sq)classes.push('check');
  if(hint&&(hint.from===sq||hint.to===sq))classes.push('hint');
  if(vision>=2&&attacked.has(sq)&&!threatened.has(sq))classes.push('atk');
  if(threatened.has(sq))classes.push('threat');
  if(prey.has(sq))classes.push('prey');
  const el=squares[i];if(el.className!==classes.join(' '))el.className=classes.join(' ');
  const file=row===7?sq[0]:'',rank=col===0?sq[1]:'';
  if(el.children[0].textContent!==rank)el.children[0].textContent=rank;if(el.children[1].textContent!==file)el.children[1].textContent=file;
 }
}
function boardMap(chess){
 const map=new Map();if(!chess)return map;
 for(let f=0;f<8;f++)for(let r=1;r<=8;r++){const sq=String.fromCharCode(97+f)+r,p=chess.pieceAt(sq);if(p)map.set(sq,p);}
 return map;
}
function placePiece(el,sq){const {col,row}=sq2view(sq);el.style.setProperty('--c',col);el.style.setProperty('--r',row);el.dataset.sq=sq;}
function makePiece(sq,p){
 const el=document.createElement('div');el.className='piece';el.dataset.key=p.color+p.type;
 el.innerHTML=pieceSvg(p.type,p.color,skinOf(state,'pieces'));placePiece(el,sq);$('#pieces').append(el);pieceEls.set(sq,el);return el;
}
function syncPieces(move=null){
 const chess=gameChess(),map=boardMap(chess),layer=$('#pieces');
 if(move&&state.preferences.animations&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const el=pieceEls.get(move.from);
  if(el){
   const taken=pieceEls.get(move.to);if(taken){taken.remove();pieceEls.delete(move.to);}
   if(move.ep){const epSq=move.to[0]+move.from[1],o=pieceEls.get(epSq);if(o){o.remove();pieceEls.delete(epSq);}}
   pieceEls.delete(move.from);placePiece(el,move.to);pieceEls.set(move.to,el);
   if(move.castle){const rank=move.from[1],rf=move.castle==='K'?'h':'a',rt=move.castle==='K'?'f':'d',rook=pieceEls.get(rf+rank);if(rook){pieceEls.delete(rf+rank);placePiece(rook,rt+rank);pieceEls.set(rt+rank,rook);}}
  }
 }
 for(const [sq,el] of [...pieceEls]){const p=map.get(sq);if(!p||el.dataset.key!==p.color+p.type){el.remove();pieceEls.delete(sq);}}
 for(const [sq,p] of map)if(!pieceEls.has(sq))makePiece(sq,p);
 for(const [sq,el] of pieceEls)if(el.dataset.sq!==sq)placePiece(el,sq);
 layer.classList.toggle('mine-black',myColor()==='b');
}
function resetPieces(){$('#pieces').innerHTML='';pieceEls.clear();syncPieces();}

function squareAt(e){
 const rect=$('#board').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 if(x<0||y<0||x>=rect.width||y>=rect.height)return null;
 return view2sq(Math.floor(x/rect.width*8),Math.floor(y/rect.height*8));
}
function selectSquare(sq){
 const chess=gameChess();selected=sq;targets=new Map();
 if(chess)for(const m of chess.moves())if(m.from===sq){const list=targets.get(m.to)||[];list.push(m);targets.set(m.to,list);}
 renderSquares();
}
function clearSelection(){selected=null;targets=new Map();renderSquares();}
function attemptMove(from,to){
 const list=targets.get(to)||[];if(!list.length)return false;
 if(list.length>1||list[0].promo&&list.length>1){showPromotion(from,to,list);return true;}
 commitMove(list[0].uci);return true;
}
function showPromotion(from,to,list){
 pendingPromotion={from,to};const box=$('#promotion'),color=myColor(),skin=skinOf(state,'pieces');
 box.innerHTML=`<div class="promo-card" data-i18n-ignore><b>${localize('升变为')}</b><div>${['q','r','b','n'].map(t=>`<button type="button" data-promo="${t}" aria-label="${localize(PIECE_NAMES[t])}">${pieceSvg(t,color,skin)}</button>`).join('')}</div><button type="button" class="ghost" data-promo="">${localize('取消')}</button></div>`;
 box.hidden=false;
 box.querySelectorAll('[data-promo]').forEach(b=>b.onclick=()=>{const t=b.dataset.promo;box.hidden=true;pendingPromotion=null;if(t)commitMove(from+to+t);else clearSelection();ui();});
}
function commitMove(uci){
 const record=playerMove(state,uci,Date.now());
 if(!record){toast('这步棋无法执行，请重新选择。');clearSelection();ui();return;}
 hint=null;selected=null;targets=new Map();afterMove(record);
}
function afterMove(record){
 audio.play(record.mate?'win':record.check?'check':record.castle?'castle':record.capture?'capture':'move');
 syncPieces(record);save();ui();announceResult();maybeAi();
}
async function maybeAi(){
 if(thinking||!aiToMove(state))return;
 const g=game(),id=g.id,plies=g.moves.length;thinking=true;ui();
 const started=Date.now();
 let uci=null;try{uci=await engine.run({kind:'ai',moves:[...g.moves],level:g.level,seed:g.seed});}catch{}
 const wait=Math.max(0,450-(Date.now()-started));if(wait)await new Promise(r=>setTimeout(r,wait));
 thinking=false;
 if(game()!==g||g.id!==id||g.moves.length!==plies||g.status!=='playing'){ui();return;}
 const record=aiReply(state,Date.now(),uci)||aiReply(state,Date.now());
 if(record){afterAi(record);}else ui();
}
function afterAi(record){
 audio.play(record.mate?'lose':record.check?'check':record.castle?'castle':record.capture?'capture':'move');
 selected=null;targets=new Map();syncPieces(record);save();ui();announceResult();
}
function announceResult(){
 const g=game();if(!g||g.status==='playing'||lastGameId===g.id+':done')return;lastGameId=g.id+':done';
 if(g.status==='won'){audio.play('win');}else if(g.status==='lost'){audio.play('lose');}
 const quote=g.mode==='challenge'?challengeView(state):null;
 if(quote?.status==='completed')toast('挑战达成！回到挑战面板领取奖励。');
}
$('#board').addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const sq=squareAt(e);if(!sq||!canMove())return;
 const chess=gameChess(),piece=chess.pieceAt(sq);
 if(selected&&targets.has(sq)){attemptMove(selected,sq);return;}
 if(piece&&piece.color===myColor()){
  selectSquare(sq);drag={sq,id:e.pointerId,x:e.clientX,y:e.clientY,active:false};
  try{$('#board').setPointerCapture(e.pointerId);}catch{}
 }else clearSelection();
});
$('#board').addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const rect=$('#board').getBoundingClientRect(),size=rect.width/8;
 if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.active=true;drag.el=pieceEls.get(drag.sq);drag.el?.classList.add('dragging');}
 if(drag.active&&drag.el){drag.el.style.transform=`translate(${e.clientX-rect.left-size/2}px,${e.clientY-rect.top-size/2}px)`;}
});
function endDrag(e,cancel=false){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 try{$('#board').releasePointerCapture(e.pointerId);}catch{}
 if(d.el){d.el.classList.remove('dragging');d.el.style.transform='';}
 if(d.active&&!cancel){const target=squareAt(e);if(target&&target!==d.sq&&targets.has(target))attemptMove(d.sq,target);}
}
$('#board').addEventListener('pointerup',e=>endDrag(e));
$('#board').addEventListener('pointercancel',e=>endDrag(e,true));

const TABS=[['challenge','挑战','🏁'],['spar','对弈','♟'],['gear','装备','🎒'],['career','成长','📈'],['assets','资产','✦']];
function renderTabs(){
 const html=TABS.map(([id,label,icon])=>`<button type="button" role="tab" class="${tab===id?'active':''}" data-tab="${id}" aria-selected="${tab===id}"><span aria-hidden="true">${icon}</span>${localize(label)}</button>`).join('');
 dom.html($('#tabs'),html);
 for(const [id] of TABS){const panel=$(`#panel-${id}`);if(panel)panel.hidden=tab!==id;}
}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)openTab(b.dataset.tab);});
function openTab(id){tab=id;renderTabs();renderPanels();}

const RESULT_TEXT={win:{checkmate:'胜利 · 将死对手'},lost:{checkmate:'失败 · 被对手将死',resign:'失败 · 你已认输'},draw:{stalemate:'和棋 · 逼和',fifty:'和棋 · 五十步规则',repetition:'和棋 · 三次重复局面',material:'和棋 · 子力不足'}};
const resultText=g=>g.status==='won'?RESULT_TEXT.win.checkmate:g.status==='lost'?RESULT_TEXT.lost[g.reason]||RESULT_TEXT.lost.checkmate:g.status==='draw'?RESULT_TEXT.draw[g.reason]||RESULT_TEXT.draw.stalemate:g.status==='expired'?'挑战超时 · 对局已冻结':'对局已放弃';
function captured(chess){
 const by={w:[],b:[]};if(!chess)return by;
 for(const r of chess.history)if(r.capture)by[r.color].push(r.capture);
 for(const k of Object.keys(by))by[k].sort((a,b)=>PIECE_VALUE[b]-PIECE_VALUE[a]);
 return by;
}
function barHtml(color,by,chess){
 const g=game(),mine=color===myColor(),skin=skinOf(state,'pieces'),enemy=color==='w'?'b':'w';
 const gain=by[color].reduce((n,t)=>n+PIECE_VALUE[t],0)-by[enemy].reduce((n,t)=>n+PIECE_VALUE[t],0);
 const name=mine?'你':g?levelName(g.level):'对手',side=color==='w'?'白方':'黑方';
 const timer=mine&&g?.mode==='challenge'?`<span class="barclock" data-clock>${clock(challengeView(state).remaining)}</span>`:'';
 const icon=mine?(gearPower(state,'crown').power>0?'♛':'♙'):'♟';
 return `<div class="who"><span class="avatar ${color}">${icon}</span><div><b>${name}</b><small>${side}${g&&!mine?` · Lv ${g.level}`:''}</small></div></div><div class="captured">${by[color].map(t=>`<span class="mini">${pieceSvg(t,enemy,skin)}</span>`).join('')}${gain>0?`<b class="adv">+${gain}</b>`:''}</div>${timer}`;
}
function renderBars(){
 const chess=gameChess(),by=captured(game()?chess:null),top=flipped?'w':'b',bottom=flipped?'b':'w';
 dom.html($('#opponent-bar'),barHtml(top,by,chess));dom.html($('#player-bar'),barHtml(bottom,by,chess));
 const live=game()?.status==='playing';
 $('#opponent-bar').classList.toggle('turn',!!live&&chess.turn===(top==='w'?1:-1));
 $('#player-bar').classList.toggle('turn',!!live&&chess.turn===(bottom==='w'?1:-1));
}
function renderStatus(){
 const g=game(),chess=gameChess();let message,pill='● 等待开局',title='自由练习';
 if(!g){message='选择“对弈”或“挑战”开始一局。';}
 else{
  title=g.mode==='challenge'?`第 ${state.daily?.challenge?.stage||challengeView(state).stage} 阶段 · ${challengeView(state).plan.name}`:`对弈 · ${levelName(g.level)}`;
  if(g.status==='playing'){
   pill=thinking?'● 对手思考中':'● 对局进行中';
   message=thinking?'对手思考中…':playerTurn(state)?(chess.inCheck()?'你被将军了！请应将。':hint?'教练推荐的着法已标出。':'轮到你走棋。'):'等待对手落子…';
  }else{pill='● 对局结束';message=resultText(g);}
 }
 dom.text($('#game-title'),title);dom.text($('#game-pill'),pill);dom.text($('#game-status'),message);
 $('#game-pill').classList.toggle('live',!!g&&g.status==='playing');
 dom.text($('#round-status'),state.round.rewardClaimed?'本轮已领奖，请开启新一轮':state.round.builds?'本轮进行中':'新一轮');
 dom.text($('#opponent-avatar'),g?['','♟','♞','♝','♜','♛'][g.level]:'♟');
}
function renderMoves(){
 const chess=gameChess(),list=chess?.history||[];
 if(!list.length){dom.html($('#movelist'),'<li class="empty">暂无落子</li>');dom.text($('#move-count'),'0 手');return;}
 let html='';for(let i=0;i<list.length;i+=2)html+=`<li><span class="n">${i/2+1}.</span><b>${esc(list[i].san)}</b><b>${list[i+1]?esc(list[i+1].san):''}</b></li>`;
 dom.html($('#movelist'),html);dom.text($('#move-count'),`${Math.ceil(list.length/2)} 手`);
 const el=$('#movelist');el.scrollTop=el.scrollHeight;
}
function renderControls(){
 const g=game(),playing=g?.status==='playing',chess=gameChess();
 $('#hint').disabled=!(canMove()&&g.hints.used<g.hints.max);
 $('#undo').disabled=!(canMove()&&g.undos.used<g.undos.max&&chess.history.length>=2);
 $('#resign').disabled=!playing;
 dom.text($('#hint-count'),g?String(Math.max(0,g.hints.max-g.hints.used)):'0');dom.text($('#undo-count'),g?String(Math.max(0,g.undos.max-g.undos.used)):'0');
}
function renderBanner(){
 const g=game(),box=$('#result-banner');
 if(!g||g.status==='playing'||g.status==='abandoned'||bannerDismissed===g.id){box.hidden=true;return;}
 const kind=g.status==='won'?'won':g.status==='lost'?'lost':g.status==='draw'?'draw':'expired',title={won:'胜利！',lost:'惜败',draw:'和棋',expired:'挑战超时'}[kind];
 const attempt=g.mode==='challenge'?challengeView(state):null,completed=attempt?.status==='completed';
 const payout=g.payout?`<div class="payout"><span>棋币</span><b>+${g.payout.coins}</b><span>经验</span><b>+${g.payout.xp}</b><span>星星</span><b>+${g.payout.stars}</b></div>`:'';
 const actions=g.mode==='challenge'?(completed?'<button class="primary" data-act="claim">领取奖励</button>':'<button class="primary" data-act="retry">重新开始挑战</button>'):'<button class="primary" data-act="spar-again">再来一局</button>';
 box.className=`resultbanner ${kind}`;
 dom.html(box,`<div class="banner-card"><h3>${title}</h3><p>${resultText(g)}</p>${payout}<div class="banner-actions">${actions}<button data-act="dismiss">关闭</button></div></div>`);
 box.hidden=false;
}
const STATUS_LABELS={ready:'待开始',active:'进行中',expired:'已超时',completed:'已达标',failed:'未达成',claimed:'今日完成'};
function renderChallenge(){
 const now=Date.now(),entry=challengeEntry(state,now),view=entry.view,plan=view.plan,a=view.attempt;
 $('.dailychallenge').dataset.state=view.status;
 dom.html($('#daily-stages'),view.stages.map(p=>`<div class="stagechip ${p.status}${p.stage===view.stage?' focus':''}"><b>${p.status==='claimed'?'✓':p.stage}</b><span>${p.name}</span><small>${p.reward} CRN</small></div>`).join(''));
 dom.text($('#daystage'),view.stageClaims.length);
 dom.text($('#stage-earned'),`今日已领 ${view.stageClaims.length} / ${view.totalStages} 阶段 · 基础奖励 ${view.earned} CRN`);
 dom.text($('#challenge-stage-label'),`第 ${view.stage} 阶段 · ${plan.name}`);
 dom.text($('#challenge-status'),STATUS_LABELS[view.status]);
 dom.text($('#challenge-clocklabel'),view.status==='active'?`第 ${view.attempts} 次尝试 · 剩余时间`:view.status==='expired'?'挑战已超时':view.status==='completed'?'达标用时':view.status==='failed'?'本次挑战未达成':'开始后按真实时间倒计时');
 renderTimers();
 const quote=rewardQuote(state,now);
 dom.text($('#challenge-reward'),`${quote.total} CRN`);
 dom.html($('#challenge-goals'),view.goals.map(g=>`<div class="goal ${g.value>=g.target?'done':''}"><i>${g.value>=g.target?'✓':'○'}</i><span>${g.label}</span><b>${Math.min(g.value,g.target)}/${g.target}</b></div>`).join(''));
 const help=entry.issues.find(i=>['round','quota','time','retry','active','completed'].includes(i.kind))||entry.issues[0];
 dom.text($('#challenge-help'),help?help.text:`对手：${levelName(plan.level)}，限时 ${plan.seconds/60} 分钟。装备就位，点击查看任务并开始。`);
 const done=view.status==='completed';
 $('#startchallenge').hidden=done;dom.text($('#startchallenge'),done?'已达标':['active','expired','failed'].includes(view.status)?'查看当前任务':'查看任务并开始');
 $('#retrychallenge').hidden=!['active','expired','failed'].includes(view.status);
 $('#claim').hidden=!done;$('#claim').disabled=!done||(chainWallet?.busy);dom.text($('#claim'),`领取第 ${view.stage} 阶段 · ${quote.total} CRN`);
}
function renderTimers(){
 const view=challengeView(state,Date.now());
 dom.text($('#challenge-timer'),clock(view.status==='active'||view.status==='completed'?view.remaining:view.status==='ready'?view.plan.seconds:view.status==='claimed'?0:view.remaining));
 $('#challenge-timer').classList.toggle('low',view.status==='active'&&view.remaining<=30);
 document.querySelectorAll('[data-clock]').forEach(el=>dom.text(el,clock(view.remaining)));
 const end=new Date(`${new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())}T00:00:00+08:00`).getTime()+86400000,left=Math.max(0,Math.floor((end-Date.now())/1000));
 dom.text($('#dayreset'),`${String(Math.floor(left/3600)).padStart(2,'0')}:${String(Math.floor(left%3600/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')} 后重置`);
}
function sparPanel(){
 const g=game(),locked=g?.status==='playing'&&g.mode==='challenge';
 const levels=[1,2,3,4,5].map(l=>`<button type="button" class="levelcard${sparSetup.level===l?' active':''}" data-act="spar-level" data-level="${l}"><span class="lvl">Lv ${l}</span><b>${LEVELS[l].name}</b><small>获胜奖励</small><em>◈ ${SPAR_COINS[l]}</em></button>`).join('');
 const colors=[['w','白方先行'],['b','黑方后手'],['r','随机']].map(([c,label])=>`<button type="button" class="${sparSetup.color===c?'active':''}" data-act="spar-color" data-color="${c}">${label}</button>`).join('');
 return `<div class="paneltitle"><h2>对弈练习</h2><span class="badge">赚取棋币</span></div><p class="muted">不限时对局。获胜赢得棋币与经验，棋币用于购买普通装备。和棋奖励 40%。</p><div class="levelchoices">${levels}</div><div class="colorchoices">${colors}</div><button class="primary" data-act="spar-start" ${locked?'disabled':''}>${locked?'挑战进行中，对弈已锁定':'开始对弈'}</button><small class="orderfoot">${g?.status==='playing'&&g.mode==='spar'?'开始新对局会放弃当前这一局。':'选择对手强度与执子颜色。'}</small>`;
}
function gearPanel(){
 const cards=SLOTS.map(type=>{
  const p=gearPower(state,type),slot=state.gear[type],ordinary=ORDINARY_TYPES.includes(type);
  const head=`<header><span class="slot-icon">${TYPE_ICONS[type]}</span><div><b>${TYPE_NAMES[type]}</b><small>${p.power>0||p.source==='nft'?esc(p.name)+' · '+effectText(p.model):'尚未装备'}</small></div><span class="tag ${p.source||'none'}">${p.source==='nft'?'NFT':p.source==='ordinary'?'普通':'空'}</span></header>`;
  let body='';
  if(ordinary){
   body+=`<div class="gradebuttons">${[1,2,3].map(grade=>{const item=ordinaryItem(type,grade),refund=Math.floor(slot.paid*.5),net=item.price-refund,own=slot.grade===grade,low=slot.grade>grade;
    return `<button type="button" data-act="buy" data-type="${type}" data-grade="${grade}" ${own||low||state.coins<net?'disabled':''}><span>${TIERS[grade-1]}</span><b>${own?'已拥有':`◈ ${net}`}</b><small>${effectText(item)}</small></button>`;}).join('')}</div>`;
   if(slot.grade>0)body+=`<button type="button" class="ghost" data-act="sell" data-type="${type}">出售普通装备 · 返还 ◈ ${sellQuote(state,type)}</button>`;
  }
  const owned=state.assets.filter(a=>CATALOG_BY_ID[a.modelId]?.type===type);
  if(owned.length)body+=`<div class="nftrow">${owned.map(a=>{const on=slot.assetId===a.id;return `<button type="button" class="${on?'on':''}" data-act="${on?'unequip':'equip'}" data-type="${type}" data-id="${esc(a.id)}" ${a.listingPrice?'disabled':''}><span>${on?'卸下':a.listingPrice?'挂单中':'装备'}</span><b>${esc(a.id)}</b><small>${CATALOG_BY_ID[a.modelId].name}</small></button>`;}).join('')}</div>`;
  else body+=`<p class="muted small">暂无此类 NFT，可在资产市场购买。</p>`;
  return `<article class="slotcard" id="slot-${type}">${head}${body}</article>`;
 }).join('');
 return `<div class="paneltitle"><h2>装备库</h2><span class="badge">◈ ${fmt(state.coins)} 棋币</span></div><p class="muted">普通装备用棋币购买，仅限本轮；NFT 永久持有，按件装备。每局开始时按装备结算提示与悔棋次数。</p>${cards}`;
}
function careerPanel(){
 const v=villageState(state),level=careerLevel(state),next=LEVEL_XP[level]??null,prev=LEVEL_XP[level-1],pct=next?Math.round((v.xp-prev)/(next-prev)*100):100;
 const research=RESEARCH.map(r=>{const q=researchQuote(state,r.id);return `<div class="researchcard"><span class="slot-icon">${r.icon}</span><div><b>${r.zh}</b><small>${r.description[0]}</small><div class="pips">${[0,1,2].map(i=>`<i class="${i<q.rank?'on':''}"></i>`).join('')}</div></div><button type="button" data-act="research" data-id="${r.id}" ${q.allowed?'':'disabled'}>${q.rank>=3?'已满级':`研究 · 需 ${q.cost} 点`}</button></div>`;}).join('');
 const rows=achievementRows(state).map(a=>`<div class="achievement ${a.claimed?'claimed':a.ready?'ready':''}"><span class="slot-icon">${a.icon}</span><div><b>${a.name}</b><small>${a.desc}</small></div><em>${a.value}/${a.target}</em><button type="button" data-act="achieve" data-id="${a.id}" ${a.ready?'':'disabled'}>${a.claimed?'已领取':a.ready?`领取 ◈ ${a.coins}`:'进行中'}</button></div>`).join('');
 const quests=QUESTS.map(q=>{const value=Math.min(q.target,v[q.metric]||0),claimed=state.questsClaimed.includes(q.id);return `<div class="achievement ${claimed?'claimed':value>=q.target?'ready':''}"><span class="slot-icon">${q.icon}</span><div><b>${q.name}</b><small>${q.desc}</small></div><em>${value}/${q.target}</em><span class="tag">${claimed?'已结算':`＋${q.reward} CRN`}</span></div>`;}).join('');
 const prefs=[['sound','声音'],['effects','音效'],['coords','棋盘坐标'],['animations','落子动画']].map(([k,label])=>`<label class="pref"><input type="checkbox" data-pref="${k}" ${state.preferences[k]?'checked':''}> ${label}</label>`).join('');
 return `<div class="paneltitle"><h2>棋手成长</h2><span class="badge">第 ${level} 级</span></div><div class="xpbar"><span style="width:${pct}%"></span></div><div class="xpmeta"><span>${v.xp} XP</span><span>${next?`下一级 ${next} XP`:'已满级'}</span><span>研究点 ${v.points}</span></div><div class="careerstats"><div><b>${v.games}</b><span>对局</span></div><div><b>${v.wins}</b><span>胜</span></div><div><b>${v.draws}</b><span>和</span></div><div><b>${v.losses}</b><span>负</span></div></div><h3 class="subhead">棋艺研究</h3>${research}<h3 class="subhead">首达奖励 · 随阶段奖励结算</h3>${quests}<h3 class="subhead">成就</h3>${rows}<h3 class="subhead">偏好</h3><div class="prefs">${prefs}</div>`;
}
function renderPanels(){
 if(tab==='spar')dom.html($('#panel-spar'),sparPanel());
 if(tab==='gear')dom.html($('#panel-gear'),gearPanel());
 if(tab==='career')dom.html($('#panel-career'),careerPanel());
}
function renderGearBar(){
 dom.html($('#gearslots'),SLOTS.map(type=>{const p=gearPower(state,type);return `<button type="button" class="slotchip ${p.source?'on':''}" data-act="gear-open" data-type="${type}"><i>${TYPE_ICONS[type]}</i><b>${TYPE_NAMES[type]}</b><small>${p.source==='nft'?'NFT':p.source==='ordinary'?'普通':'未装备'}</small></button>`;}).join(''));
}
function renderAssets(){
 dom.text($('#assetcount'),state.assets.length);dom.text($('#placedcount'),SLOTS.filter(t=>state.gear[t].assetId).length);
 dom.text($('#assetvalue'),fmt(state.assets.reduce((n,a)=>n+(CATALOG_BY_ID[a.modelId]?.price||0),0)));
}
let shownGame=null,shownPlies=0,shownSkin=null;
function ui(deferSave=false){
 const g=game();
 if((g?.id||null)!==shownGame){
  shownGame=g?.id||null;shownPlies=0;selected=null;targets=new Map();hint=null;thinking=false;pendingPromotion=null;$('#promotion').hidden=true;
  flipped=g?g.color==='b':false;resetPieces();
 }else if((g?.moves.length||0)<shownPlies){selected=null;targets=new Map();hint=null;syncPieces();}
 shownPlies=g?.moves.length||0;
 const skin=skinOf(state,'pieces');if(skin!==shownSkin){shownSkin=skin;resetPieces();}
 dom.text($('#token'),fmt(Math.floor(state.token*100)/100));dom.text($('#token-symbol'),`${CURRENCY.symbol} ${CURRENCY.name}`);
 dom.text($('#coins'),fmt(state.coins));dom.text($('#stars'),fmt(state.stars));
 renderBars();renderStatus();renderMoves();renderControls();renderBanner();renderChallenge();renderTabs();renderPanels();renderGearBar();renderAssets();renderSquares();
 if(marketActive)renderMarket();
 save(deferSave);
}

async function requestHint(){
 const g=game();if(!canMove()||g.hints.used>=g.hints.max){toast('没有可用的教练提示了。');return;}
 thinking=true;ui();const id=g.id,plies=g.moves.length;
 let result=null;try{result=await engine.run({kind:'hint',moves:[...g.moves],tier:g.coachTier});}catch{}
 thinking=false;
 if(game()!==g||g.id!==id||g.moves.length!==plies||!result?.uci){ui();return;}
 if(useHint(state)){hint={from:result.uci.slice(0,2),to:result.uci.slice(2,4)};audio.play('click');}
 ui();
}
function doUndo(){
 if(!canMove())return;
 if(!undoMove(state,Date.now())){toast('现在无法悔棋。');return;}
 audio.play('click');selected=null;targets=new Map();hint=null;syncPieces();ui();
}
function doResign(){
 const g=game();if(!g||g.status!=='playing')return;
 openModal(`<div class="eyebrow">RESIGN</div><h1>确认认输？</h1><p>本局将记为失败。${g.mode==='challenge'?'挑战倒计时仍在继续，可以重新开始挑战。':'对弈不扣除棋币。'}</p><div class="modalactions"><button data-act="close">继续对局</button><button class="primary" data-act="confirm-resign">确认认输</button></div>`);
}
function startSparGame(){
 const color=sparSetup.color==='r'?(Math.random()<.5?'w':'b'):sparSetup.color,seed=Math.random().toString(36).slice(2,12)||'seed';
 if(!startSpar(state,sparSetup.level,color,seed,Date.now())){toast('挑战进行中，无法开始对弈。');return;}
 bannerDismissed=null;audio.play('click');ui();maybeAi();
}
async function beginFlow(retry){
 const entry=challengeEntry(state);
 if(!(retry?entry.canRetry:entry.canStart)){previewChallenge();return;}
 closeModal();
 try{if(chainWallet.live)await chainWallet.begin();}catch(e){toast(e.message);return;}
 const now=Date.now(),ok=retry?retryDailyChallenge(state,now):startDailyChallenge(state,entry.view.plan.id,now);
 if(!ok){toast('无法开始挑战，请检查装备与时间。');ui();return;}
 bannerDismissed=null;tab='challenge';audio.play('click');toast('挑战开始！倒计时已启动。');ui();
}
async function claimFlow(){
 const view=challengeView(state);if(view.status!=='completed')return;
 const quote=rewardQuote(state),stage=view.stage;
 try{if(chainWallet.live)await chainWallet.claim();else if(!claimReward(state,Date.now())){toast('暂时无法领取，请稍后再试。');return;}}
 catch(e){toast(e.message);return;}
 audio.play('claim');toast(`第 ${stage} 阶段奖励已到账：＋${quote.total} CRN。开启新一轮后可挑战下一阶段。`);ui();
}
function previewChallenge(){
 const entry=challengeEntry(state),view=entry.view,plan=view.plan;
 const checks=entry.readiness.checks.map(c=>`<li class="${c.ok?'ok':'bad'}"><i>${c.ok?'✓':'✕'}</i><div><b>${c.label}</b><small>${c.reason}</small></div></li>`).join('');
 const issues=entry.issues.map(i=>`<li class="issue ${i.kind}"><i>!</i><div>${i.text}</div></li>`).join('');
 const retry=entry.canRetry;
 openModal(`<div class="eyebrow">STAGE ${plan.stage} · ${plan.difficulty}</div><h1>${plan.name}</h1><p class="lead">对手：${levelName(plan.level)} · 限时 ${plan.seconds/60} 分钟 · 奖励 ${plan.reward} CRN</p><p>${plan.tip}</p><h3 class="subhead">本阶段目标</h3><ul class="goallist">${plan.goals.map(g=>`<li><i>○</i>${g.label}</li>`).join('')}</ul><h3 class="subhead">装备检查</h3><ul class="checklist">${checks}</ul>${issues?`<ul class="issuelist">${issues}</ul>`:''}<div class="modalactions"><button data-act="close">返回</button>${entry.readiness.ready?'':'<button data-act="gear-open" data-type="coach">去装备库</button>'}${view.needsRebuild?'<button data-act="new-round">开启新一轮</button>':''}<button class="primary" data-act="confirm-challenge" data-retry="${retry}" ${entry.canBegin?'':'disabled'}>${entry.startLabel}</button></div>`);
}
function previewNewRound(){
 const quote=setupQuote(state),affordable=quote.cost<=START_COINS,has=quote.items.length+quote.nfts.length>0;
 const list=[...quote.items.map(i=>`<li>${i.name}<b>◈ ${i.price}</b></li>`),...quote.nfts.map(n=>`<li>${CATALOG_BY_ID[state.assets.find(a=>a.id===n.assetId).modelId].name}<b>NFT</b></li>`)].join('');
 openModal(`<div class="eyebrow">NEW ROUND</div><h1>开启新一轮</h1><p>每一笔新的 CRN 奖励都需要一轮未领奖的新局。已有的 CRN、NFT、成长、已领阶段与今日进度都会保留；棋币重置为 ${fmt(START_COINS)}，普通装备清空，NFT 回到背包。</p>${has?`<h3 class="subhead">上一轮装备</h3><ul class="setuplist">${list}</ul>`:''}<div class="modalactions"><button data-act="close">取消</button><button data-act="confirm-newround" data-reuse="false">空白开局</button><button class="primary" data-act="confirm-newround" data-reuse="true" ${has&&affordable?'':'disabled'}>${has?(affordable?`沿用装备 · 花费 ◈ ${quote.cost}`:'预算不足，无法沿用'):'没有可沿用的装备'}</button></div>`);
}
function startNewRound(reuse){
 restartRound(state,Date.now(),{reuse});bannerDismissed=null;closeModal();audio.play('click');toast(reuse?'新一轮已开始，装备已按现价重新购置。':`新一轮已开始，获得 ${fmt(START_COINS)} 棋币。`);ui();
}
function guide(){
 const rows=CHALLENGES.map(p=>`<tr><td>${p.stage} · ${p.name}</td><td>${p.seconds/60} 分钟</td><td>${levelName(p.level)}</td><td>${p.reward} CRN</td></tr>`).join('');
 openModal(`<div class="eyebrow">THE CHESS REALM HANDBOOK</div><h1>先下好一盘棋</h1><p>棋境使用标准国际象棋规则，包括王车易位、吃过路兵、升变，以及将死、逼和、五十步和三次重复局面。你执白先行，也可以在对弈里选择黑方。</p><h3 class="subhead">棋币与 CRN</h3><p>棋币是每一轮的经营资金，用于购买普通装备，只在对弈中赚取。CRN 是永久保留的奖励与交易代币，用于购买与交易棋具 NFT，并由每日阶段挑战发放。</p><h3 class="subhead">装备</h3><p>棋艺教练提供提示，悔棋沙漏撤回失误，战场视野标出危险，金库与学院提高对弈收益。棋子、棋盘和王冠是外观与荣誉。普通装备为同档 NFT 的 60%、75%、90% 效果。</p><h3 class="subhead">每日五阶段</h3><table class="guidetable"><thead><tr><th>阶段</th><th>时限</th><th>对手</th><th>奖励</th></tr></thead><tbody>${rows}</tbody></table><p>阶段依次解锁，每阶段每天限领一次，北京时间 00:00 重置。每次领奖后需要开启新一轮才能挑战下一阶段。未完成的挑战可以带着装备反复重试。</p><h3 class="subhead">钱包</h3><p>连接 MetaMask 并切换到 Ethereum Sepolia，可以使用链上 CRN、NFT 与市场；领奖时服务端会重放你的全部棋谱再签发凭证，改动本地数据无法铸造奖励。</p>`);
}
function accountDialog(){
 openModal(`<div class="eyebrow">LOCAL DEMO</div><h1>本地体验账户</h1><p>两个本地棋手的棋局、棋币与资产相互独立，用来体验交易。连接钱包后使用链上账户。</p><div class="accountlist">${Object.entries(world.accounts).map(([id,s])=>`<button class="accountcard ${id===world.active?'active':''}" data-act="switch-account" data-id="${id}"><b>棋手 ${id}</b><span>${fmt(s.token)} CRN · ${s.assets.length} NFT</span></button>`).join('')}</div>`);
}
function switchAccount(id){
 if(!world.accounts[id])return;world.active=id;state=world.accounts[id];shownGame='__switch__';bannerDismissed=null;closeModal();toast(`已切换到棋手 ${id}，显示该账户的棋局、资产与余额。`);ui();maybeAi();
}
function switchWorld(next,key){
 world=next;activeSaveKey=key;world.activity??=[];
 for(const [id,account] of Object.entries(world.accounts)){account.accountId??=id;normalizeState(account);}
 if(!world.accounts[world.active])world.active=Object.keys(world.accounts)[0];
 state=world.accounts[world.active];shownGame='__switch__';bannerDismissed=null;thinking=false;ui();maybeAi();
}

const record=(kind,asset,price=0,seller=null)=>{world.activity.unshift({kind,assetId:asset.id,modelId:asset.modelId,price,buyer:world.active,seller,at:Date.now()});world.activity.length=Math.min(world.activity.length,60);};
const allAssets=()=>chainWallet?.live?chainWallet.assets:Object.entries(world.accounts).flatMap(([owner,s])=>s.assets.map(asset=>({owner,asset,model:CATALOG_BY_ID[asset.modelId]})));
const ownerLabel=owner=>chainWallet?.live?`${owner.slice(0,6)}…${owner.slice(-4)}`:`棋手 ${owner}`;
const isMine=owner=>chainWallet?.live?owner===chainWallet.address:owner===world.active;
const favKey=(entry)=>entry.asset?entry.asset.id:entry.id;
function showPlay(){document.body.classList.remove('market-mode');marketActive=false;$('#playmain').hidden=false;$('#marketpage').hidden=true;document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view==='play'));window.scrollTo({top:0,behavior:'instant'});ui(true);}
function showMarket(view='catalog'){marketActive=true;marketView=view;document.body.classList.add('market-mode');$('#playmain').hidden=true;$('#marketpage').hidden=false;document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view==='market'));window.scrollTo({top:0,behavior:'instant'});buildMarketShell();renderMarket();chainWallet?.refreshMarket();}
function buildMarketShell(){
 const views=[['catalog','资产发行'],['listings','玩家挂单'],['mine','我的 NFT'],['favorites','收藏'],['activity','交易动态']];
 dom.replaceHTML($('#marketpage'),`<section class="exhero"><div><div class="eyebrow">THE CHESS REALM EXCHANGE</div><h1>资产市场</h1><p>用 CRN 购买棋具 NFT，装备后永久使用，也可以挂单交易。</p></div><div class="exbalance"><span>可用余额</span><b id="marketbalance">0</b><small>CRN</small></div></section><div class="exstats" id="exstats"></div><nav class="exviews" id="exviews">${views.map(([id,label])=>`<button type="button" data-act="mview" data-view="${id}">${label}</button>`).join('')}</nav><div class="exfilters" id="exfilters"><input id="ex-q" type="search" placeholder="搜索名称、类型或编号" aria-label="搜索"><select id="ex-type" aria-label="类型"><option value="all">全部类型</option>${SLOTS.map(t=>`<option value="${t}">${TYPE_NAMES[t]}</option>`).join('')}</select><select id="ex-tier" aria-label="品质"><option value="all">全部品质</option><option value="1">一星</option><option value="2">二星</option><option value="3">三星</option></select><input id="ex-min" type="number" min="0" placeholder="最低价" aria-label="最低价"><input id="ex-max" type="number" min="0" placeholder="最高价" aria-label="最高价"><select id="ex-sort" aria-label="排序"><option value="price-low">价格从低到高</option><option value="price-high">价格从高到低</option><option value="name">按名称</option></select></div><div class="exgrid" id="exgrid"></div>`);
 for(const [id,key] of [['ex-q','q'],['ex-type','type'],['ex-tier','tier'],['ex-min','min'],['ex-max','max'],['ex-sort','sort']]){const el=$('#'+id);el.value=marketFilters[key];el.oninput=el.onchange=()=>{marketFilters[key]=el.value;renderMarket();};}
}
function marketItems(){
 const f=marketFilters,min=f.min===''?0:Number(f.min),max=f.max===''?Infinity:Number(f.max);
 let items;
 if(marketView==='catalog')items=CATALOG.map(m=>({model:m,price:m.price,id:m.id,kind:'catalog'}));
 else if(marketView==='listings')items=allAssets().filter(e=>e.asset.listingPrice).map(e=>({...e,model:CATALOG_BY_ID[e.asset.modelId],price:e.asset.listingPrice,id:e.asset.id,kind:'listing'}));
 else if(marketView==='mine')items=state.assets.map(a=>({asset:a,owner:chainWallet?.live?chainWallet.address:world.active,model:CATALOG_BY_ID[a.modelId],price:a.listingPrice||CATALOG_BY_ID[a.modelId].price,id:a.id,kind:'mine'}));
 else items=[...CATALOG.map(m=>({model:m,price:m.price,id:m.id,kind:'catalog'})),...allAssets().filter(e=>e.asset.listingPrice).map(e=>({...e,model:CATALOG_BY_ID[e.asset.modelId],price:e.asset.listingPrice,id:e.asset.id,kind:'listing'}))].filter(i=>state.favorites.includes(i.id));
 items=items.filter(i=>i.model&&(f.type==='all'||i.model.type===f.type)&&(f.tier==='all'||String(i.model.tier)===f.tier)&&i.price>=min&&i.price<=max&&searchMatches(f.q,i.model.name,TYPE_NAMES[i.model.type],i.id,effectText(i.model)));
 const sorter={'price-low':(a,b)=>a.price-b.price,'price-high':(a,b)=>b.price-a.price,name:(a,b)=>a.model.name.localeCompare(b.model.name,'zh')}[f.sort];
 return items.sort(sorter);
}
function cardHtml(i){
 const m=i.model,fav=state.favorites.includes(i.id),own=i.kind==='listing'&&isMine(i.owner);
 const price=i.kind==='mine'&&!i.asset.listingPrice?'':`<b>${fmt(i.price)} CRN</b>`;
 let actions='';
 if(i.kind==='catalog')actions=`<button class="primary" data-act="mbuy" data-model="${m.id}">${chainWallet?.live||!chainWallet?.connected?'购买':'购买'}</button>`;
 else if(i.kind==='listing')actions=own?`<button data-act="mcancel" data-id="${esc(i.id)}">取消挂单</button>`:`<button class="primary" data-act="mlbuy" data-id="${esc(i.id)}" data-owner="${esc(i.owner)}" data-price="${i.price}">购买</button>`;
 else actions=i.asset.listingPrice?`<button data-act="mcancel" data-id="${esc(i.id)}">取消挂单</button>`:`<button data-act="mlist" data-id="${esc(i.id)}">挂单</button><button data-act="${equippedSlot(state,i.id)?'unequip':'equip'}" data-type="${m.type}" data-id="${esc(i.id)}">${equippedSlot(state,i.id)?'卸下':'装备'}</button>`;
 return `<article class="nftcard"><button class="fav ${fav?'on':''}" data-act="fav" data-key="${esc(i.id)}" aria-label="收藏" aria-pressed="${fav}">${fav?'★':'☆'}</button><button class="artbtn" data-act="mdetail" data-id="${esc(i.id)}" data-kind="${i.kind}" aria-label="${esc(m.name)}">${assetArt(m)}</button><div class="nftbody"><span class="tag">${TYPE_NAMES[m.type]}</span><h3>${m.name}</h3>${i.kind==='catalog'?'':`<small class="nid">${esc(i.id)}${i.owner?` · ${ownerLabel(i.owner)}`:''}</small>`}<p>${effectText(m)}</p><div class="nftfoot">${price}<div class="cardactions">${actions}</div></div></div></article>`;
}
function renderMarket(){
 if(!marketActive||!$('#exgrid'))return;
 const items=marketItems(),listed=allAssets().filter(e=>e.asset.listingPrice),volume=world.activity.filter(a=>a.kind==='sale').reduce((n,a)=>n+a.price,0);
 dom.text($('#marketbalance'),fmt(state.token));
 dom.html($('#exstats'),`<div><b>${listed.length}</b><span>在售挂单</span></div><div><b>${state.assets.length}</b><span>我的 NFT</span></div><div><b>${chainWallet?.live?chainWallet.totalMinted:world.accounts?Object.values(world.accounts).reduce((n,s)=>n+s.assets.length,0):0}</b><span>已发行</span></div><div><b>${fmt(volume)}</b><span>本机记录成交额</span></div>`);
 document.querySelectorAll('#exviews button').forEach(b=>b.classList.toggle('active',b.dataset.view===marketView));
 $('#exfilters').hidden=marketView==='activity';
 if(marketView==='activity'){
  dom.html($('#exgrid'),world.activity.length?`<ul class="activity">${world.activity.map(a=>`<li><span class="tag">${{mint:'发行',listed:'上架',cancelled:'取消挂单',sale:'成交'}[a.kind]}</span><b>${CATALOG_BY_ID[a.modelId]?.name||''}</b><small>${esc(a.assetId)}</small><em>${a.price?fmt(a.price)+' CRN':''}</em></li>`).join('')}</ul>`:'<p class="empty">暂无交易动态。</p>');return;
 }
 dom.html($('#exgrid'),items.length?items.map(cardHtml).join(''):'<p class="empty">没有符合条件的资产。</p>');
}
function assetDetail(id,kind){
 const entry=kind==='catalog'?{model:CATALOG_BY_ID[id],price:CATALOG_BY_ID[id].price,id}:marketItems().find(i=>i.id===id)||allAssets().map(e=>({...e,model:CATALOG_BY_ID[e.asset.modelId],id:e.asset.id,price:e.asset.listingPrice})).find(i=>i.id===id);
 if(!entry?.model)return;const m=entry.model;
 openModal(`<div class="detail">${assetArt(m)}<div><span class="tag">${TYPE_NAMES[m.type]}</span><h1>${m.name}</h1>${kind==='catalog'?'':`<p class="nid">${esc(id)}</p>`}<p>${effectText(m)}</p><ul class="specs"><li><span>品质</span><b>${'★'.repeat(m.tier)}</b></li><li><span>发行价</span><b>${m.price} CRN</b></li>${m.skin?`<li><span>外观</span><b>${SKIN_NAMES[m.skin]}</b></li>`:''}</ul></div></div><div class="modalactions"><button data-act="close">关闭</button>${kind==='catalog'?`<button class="primary" data-act="mbuy" data-model="${m.id}">以 ${m.price} CRN 购买</button>`:''}</div>`);
}
function listingForm(id){
 const a=state.assets.find(x=>x.id===id),m=a&&CATALOG_BY_ID[a.modelId];if(!m)return;
 if(equippedSlot(state,id)){toast('请先卸下装备，再挂单出售。');return;}
 openModal(`<div class="eyebrow">LIST NFT</div><h1>挂单出售</h1><p>${m.name} · ${esc(id)}</p><label class="field">售价（整数 CRN）<input id="list-price" type="number" min="1" max="1000000" step="1" value="${m.price}"></label><div class="modalactions"><button data-act="close">取消</button><button class="primary" data-act="list-confirm" data-id="${esc(id)}">确认挂单</button></div>`);
}
async function marketAction(act,el){
 try{
  if(act==='mbuy'){
   const m=CATALOG_BY_ID[el.dataset.model];
   if(chainWallet.live){await chainWallet.buy(m.id);toast(`购买成功，${m.name} 已进入我的 NFT。`);}
   else{
    if(state.token<m.price){toast(`还差 ${m.price-state.token} CRN`);return;}
    state.token-=m.price;const a=mint(state,m.id,m.price);record('mint',a,m.price);toast(`购买成功，${m.name} 已进入我的 NFT。`);
   }
   closeModal();audio.play('claim');ui();
  }else if(act==='mlbuy'){
   const id=el.dataset.id,price=Number(el.dataset.price);
   if(chainWallet.live)await chainWallet.buyListing(id,price);
   else{const asset=world.accounts[el.dataset.owner]?.assets.find(a=>a.id===id);if(!transferListing(world.accounts,world.active,el.dataset.owner,id,price)){toast('无法成交，请检查余额与挂单状态。');return;}record('sale',asset||{id,modelId:''},price,el.dataset.owner);}
   toast('购买成功，NFT 已转入你的背包。');audio.play('claim');ui();
  }else if(act==='mcancel'){
   const id=el.dataset.id;
   if(chainWallet.live)await chainWallet.cancelListing(id);else{const a=state.assets.find(x=>x.id===id);if(a){delete a.listingPrice;record('cancelled',a);}}
   toast('挂单已取消。');ui();
  }else if(act==='list-confirm'){
   const id=el.dataset.id,price=Number($('#list-price').value);
   if(!Number.isSafeInteger(price)||price<1||price>1000000){toast('请输入 1 到 1000000 之间的整数价格。');return;}
   if(chainWallet.live){await chainWallet.list(id,price);}
   else if(listAsset(state,id,price))record('listed',state.assets.find(a=>a.id===id),price);else{toast('无法挂单，请先卸下装备。');return;}
   closeModal();toast('已挂单，等待买家购买。');ui();
  }
 }catch(e){toast(e.message);}
}

document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 const act=el.dataset.act;
 switch(act){
  case 'close':closeModal();break;
  case 'dismiss':bannerDismissed=game()?.id;renderBanner();break;
  case 'spar-level':sparSetup.level=Number(el.dataset.level);renderPanels();break;
  case 'spar-color':sparSetup.color=el.dataset.color;renderPanels();break;
  case 'spar-start':startSparGame();break;
  case 'spar-again':startSparGame();break;
  case 'claim':await claimFlow();break;
  case 'retry':previewChallenge();break;
  case 'confirm-challenge':await beginFlow(el.dataset.retry==='true');break;
  case 'new-round':previewNewRound();break;
  case 'confirm-newround':startNewRound(el.dataset.reuse==='true');break;
  case 'confirm-resign':closeModal();if(resignGame(state,Date.now())){audio.play('lose');ui();}break;
  case 'buy':if(buyOrdinary(state,el.dataset.type,Number(el.dataset.grade),Date.now())){audio.play('click');toast(`${ordinaryItem(el.dataset.type,Number(el.dataset.grade)).name}已购置。`);ui();}else toast('棋币不足或已拥有更高档装备。');break;
  case 'sell':{const name=ordinaryItem(el.dataset.type,state.gear[el.dataset.type].grade)?.name,refund=sellQuote(state,el.dataset.type);if(sellOrdinary(state,el.dataset.type,Date.now())){toast(`${name}已出售，＋${refund} 棋币已到账。`);ui();}break;}
  case 'equip':if(equipAsset(state,el.dataset.id,Date.now())){audio.play('click');toast('NFT 已装备。');ui();}else toast('无法装备：NFT 可能正在挂单。');break;
  case 'unequip':{const type=el.dataset.type||equippedSlot(state,el.dataset.id);if(unequipType(state,type,Date.now())){toast('NFT 已卸下。');ui();}break;}
  case 'research':if(buyResearch(state,el.dataset.id)){audio.play('click');ui();}break;
  case 'achieve':if(claimAchievement(state,el.dataset.id)){audio.play('claim');toast('成就奖励已到账。');ui();}break;
  case 'gear-open':closeModal();if(marketActive)showPlay();openTab('gear');setTimeout(()=>$(`#slot-${el.dataset.type}`)?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);break;
  case 'switch-account':switchAccount(el.dataset.id);break;
  case 'mview':marketView=el.dataset.view;renderMarket();break;
  case 'fav':{const k=el.dataset.key,i=state.favorites.indexOf(k);if(i>=0)state.favorites.splice(i,1);else state.favorites.push(k);save();renderMarket();break;}
  case 'mdetail':assetDetail(el.dataset.id,el.dataset.kind);break;
  case 'mlist':listingForm(el.dataset.id);break;
  case 'mbuy':case 'mlbuy':case 'mcancel':case 'list-confirm':await marketAction(act,el);break;
 }
});
document.addEventListener('change',e=>{const k=e.target.dataset?.pref;if(k){state.preferences[k]=e.target.checked;audio.update();save();ui(true);}});
$('#hint').onclick=requestHint;$('#undo').onclick=doUndo;$('#resign').onclick=doResign;
$('#flip').onclick=()=>{flipped=!flipped;for(const [sq,el] of pieceEls)placePiece(el,sq);renderSquares();renderBars();};
$('#startchallenge').onclick=previewChallenge;$('#retrychallenge').onclick=previewChallenge;$('#claim').onclick=claimFlow;
$('#newround').onclick=previewNewRound;$('#reset').onclick=previewNewRound;$('#openassets').onclick=()=>showMarket('mine');
$('#wallet').onclick=accountDialog;
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>{const v=b.dataset.view;if(v==='market')showMarket('catalog');else if(v==='guide')guide();else showPlay();});
document.addEventListener('keydown',e=>{
 if($('#modal').open||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)||marketActive||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(k==='f')$('#flip').click();else if(k==='h'&&!$('#hint').disabled)requestHint();else if(k==='u'&&!$('#undo').disabled)doUndo();else if(k==='escape'){clearSelection();}
});
document.addEventListener('languagechange',()=>{renderTabs();renderBars();});
let tickCount=0;
setInterval(()=>{
 const now=Date.now();
 if(syncGame(state,now)){ui();audio.play('warn');toast('挑战时间到，对局已冻结。可重新开始挑战。');}
 renderTimers();if(++tickCount%20===0)ui(true);
},250);
window.addEventListener('pagehide',()=>save());
chainWallet=mountChainWallet({getState:()=>state,getWorld:()=>world,switchWorld,notify:toast,refresh:()=>ui(),marketUpdated:()=>renderMarket(),dialog:openModal});
buildBoard();ui();maybeAi();
