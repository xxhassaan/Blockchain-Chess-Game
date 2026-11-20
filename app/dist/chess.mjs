export const WHITE=1,BLACK=-1;
export const START_FEN='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const TYPE_LETTERS=' pnbrqk';
const P=1,N=2,B=3,R=4,Q=5,K=6;
const VALUE=[0,100,320,330,500,900,0];
const KNIGHT=[-33,-31,-18,-14,14,18,31,33],KING=[-17,-16,-15,-1,1,15,16,17],DIAGONAL=[-17,-15,15,17],STRAIGHT=[-16,-1,1,16];
const RIGHTS=new Int8Array(128).fill(15);
RIGHTS[4]=12;RIGHTS[7]=14;RIGHTS[0]=13;RIGHTS[116]=3;RIGHTS[119]=11;RIGHTS[112]=7;
const MATE=100000;
export const squareName=s=>'abcdefgh'[s&7]+((s>>4)+1);
export const squareIndex=name=>'abcdefgh'.indexOf(name[0])+16*(Number(name[1])-1);
const moveFrom=m=>m&127,moveTo=m=>(m>>7)&127,movePromo=m=>(m>>14)&7,moveFlag=m=>m>>17;
const encode=(from,to,promo=0,flag=0)=>from|(to<<7)|(promo<<14)|(flag<<17);
const uciOf=m=>squareName(moveFrom(m))+squareName(moveTo(m))+(movePromo(m)?TYPE_LETTERS[movePromo(m)]:'');
const PST=[null,
[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]];
const KING_END=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];

export class Position{
  constructor(){this.b=new Int8Array(128);this.side=WHITE;this.castle=0;this.ep=-1;this.half=0;this.full=1;this.king=[-1,-1];this.stack=[];}
  setFen(fen){
    const parts=String(fen).trim().split(/\s+/);if(parts.length<4)throw Error('Invalid FEN.');
    this.b.fill(0);this.king=[-1,-1];this.stack=[];
    const rows=parts[0].split('/');if(rows.length!==8)throw Error('Invalid FEN board.');
    rows.forEach((row,i)=>{let file=0;for(const ch of row){
      if(/\d/.test(ch))file+=Number(ch);
      else{const type=TYPE_LETTERS.indexOf(ch.toLowerCase());if(type<1||file>7)throw Error('Invalid FEN piece.');const sq=(7-i)*16+file++;this.b[sq]=ch===ch.toLowerCase()?-type:type;if(type===K)this.king[ch===ch.toLowerCase()?1:0]=sq;}
    }if(file!==8)throw Error('Invalid FEN rank.');});
    if(this.king[0]<0||this.king[1]<0)throw Error('Both kings are required.');
    this.side=parts[1]==='b'?BLACK:WHITE;
    this.castle=(parts[2].includes('K')?1:0)|(parts[2].includes('Q')?2:0)|(parts[2].includes('k')?4:0)|(parts[2].includes('q')?8:0);
    this.ep=parts[3]==='-'?-1:squareIndex(parts[3]);this.half=Number(parts[4]||0);this.full=Number(parts[5]||1);
    return this;
  }
  fen(){
    let rows=[];
    for(let r=7;r>=0;r--){let row='',empty=0;for(let f=0;f<8;f++){const p=this.b[r*16+f];if(!p)empty++;else{if(empty){row+=empty;empty=0}const ch=TYPE_LETTERS[Math.abs(p)];row+=p>0?ch.toUpperCase():ch;}}rows.push(row+(empty||''));}
    const rights=(this.castle&1?'K':'')+(this.castle&2?'Q':'')+(this.castle&4?'k':'')+(this.castle&8?'q':'');
    return `${rows.join('/')} ${this.side===WHITE?'w':'b'} ${rights||'-'} ${this.ep<0?'-':squareName(this.ep)} ${this.half} ${this.full}`;
  }
  attacked(sq,by){
    const b=this.b;
    for(const d of by===WHITE?[-15,-17]:[15,17]){const t=sq+d;if(!(t&0x88)&&b[t]===by*P)return true;}
    for(const d of KNIGHT){const t=sq+d;if(!(t&0x88)&&b[t]===by*N)return true;}
    for(const d of KING){const t=sq+d;if(!(t&0x88)&&b[t]===by*K)return true;}
    for(const d of DIAGONAL){let t=sq+d;while(!(t&0x88)){const p=b[t];if(p){if(p===by*B||p===by*Q)return true;break;}t+=d;}}
    for(const d of STRAIGHT){let t=sq+d;while(!(t&0x88)){const p=b[t];if(p){if(p===by*R||p===by*Q)return true;break;}t+=d;}}
    return false;
  }
  inCheck(side=this.side){return this.attacked(this.king[side===WHITE?0:1],-side);}
  pseudo(captures=false){
    const out=[],b=this.b,side=this.side,dir=side*16,startRank=side===WHITE?1:6,promoRank=side===WHITE?6:1;
    for(let sq=0;sq<128;sq++){
      if(sq&0x88){sq+=7;continue;}
      const p=b[sq];if(p*side<=0)continue;const type=Math.abs(p);
      if(type===P){
        const rank=sq>>4,one=sq+dir;
        if(!(one&0x88)&&!b[one]){
          if(rank===promoRank){for(const promo of [Q,R,B,N])out.push(encode(sq,one,promo));}
          else if(!captures){out.push(encode(sq,one));if(rank===startRank&&!b[one+dir])out.push(encode(sq,one+dir,0,8));}
        }
        for(const c of [dir-1,dir+1]){
          const t=sq+c;if(t&0x88)continue;
          if(b[t]*side<0){if(rank===promoRank){for(const promo of [Q,R,B,N])out.push(encode(sq,t,promo));}else out.push(encode(sq,t));}
          else if(t===this.ep)out.push(encode(sq,t,0,1));
        }
      }else if(type===N||type===K){
        for(const d of type===N?KNIGHT:KING){const t=sq+d;if(t&0x88)continue;const q=b[t];if(q*side<=0&&(!captures||q))out.push(encode(sq,t));}
        if(type===K&&!captures){
          const home=side===WHITE?4:116,enemy=-side;
          if(sq===home&&!this.attacked(home,enemy)){
            if(this.castle&(side===WHITE?1:4)&&!b[home+1]&&!b[home+2]&&b[home+3]===side*R&&!this.attacked(home+1,enemy)&&!this.attacked(home+2,enemy))out.push(encode(home,home+2,0,2));
            if(this.castle&(side===WHITE?2:8)&&!b[home-1]&&!b[home-2]&&!b[home-3]&&b[home-4]===side*R&&!this.attacked(home-1,enemy)&&!this.attacked(home-2,enemy))out.push(encode(home,home-2,0,4));
          }
        }
      }else{
        for(const d of type===B?DIAGONAL:type===R?STRAIGHT:[...DIAGONAL,...STRAIGHT]){
          let t=sq+d;
          while(!(t&0x88)){const q=b[t];if(q*side>0)break;if(q){out.push(encode(sq,t));break;}if(!captures)out.push(encode(sq,t));t+=d;}
        }
      }
    }
    return out;
  }
  make(m){
    const b=this.b,side=this.side,from=moveFrom(m),to=moveTo(m),promo=movePromo(m),flag=moveFlag(m),piece=b[from];
    let captured=b[to],captureSq=to;
    if(flag&1){captureSq=to-side*16;captured=b[captureSq];b[captureSq]=0;}
    this.stack.push({m,captured,captureSq,castle:this.castle,ep:this.ep,half:this.half,king:[...this.king]});
    b[to]=promo?side*promo:piece;b[from]=0;
    if(flag&2){b[to-1]=b[to+1];b[to+1]=0;}
    if(flag&4){b[to+1]=b[to-2];b[to-2]=0;}
    if(Math.abs(piece)===K)this.king[side===WHITE?0:1]=to;
    this.castle&=RIGHTS[from]&RIGHTS[to];
    this.ep=flag&8?from+side*16:-1;
    this.half=Math.abs(piece)===P||captured?0:this.half+1;
    if(side===BLACK)this.full++;
    this.side=-side;
  }
  unmake(){
    const u=this.stack.pop(),b=this.b,m=u.m,from=moveFrom(m),to=moveTo(m),promo=movePromo(m),flag=moveFlag(m);
    this.side=-this.side;const side=this.side;if(side===BLACK)this.full--;
    const piece=promo?side*P:b[to];
    b[from]=piece;b[to]=0;
    if(flag&1)b[u.captureSq]=u.captured;else b[to]=u.captured;
    if(flag&2){b[to+1]=b[to-1];b[to-1]=0;}
    if(flag&4){b[to-2]=b[to+1];b[to+1]=0;}
    this.castle=u.castle;this.ep=u.ep;this.half=u.half;this.king=u.king;
  }
  legal(captures=false){
    const out=[];
    for(const m of this.pseudo(captures)){const mover=this.side;this.make(m);if(!this.attacked(this.king[mover===WHITE?0:1],-mover))out.push(m);this.unmake();}
    return out;
  }
  key(){
    let h=2166136261;const b=this.b;
    for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}h=Math.imul(h^(b[sq]+7),16777619);}
    return `${(h>>>0).toString(36)}${this.side}${this.castle}${this.ep<0?'':this.ep}`;
  }
  insufficient(){
    const minors=[];
    for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}const t=Math.abs(this.b[sq]);if(t===P||t===R||t===Q)return false;if(t===N||t===B)minors.push({t,color:(sq&7)+(sq>>4)&1,side:Math.sign(this.b[sq])});}
    if(minors.length<=1)return true;
    return minors.every(x=>x.t===B)&&minors.every(x=>x.color===minors[0].color);
  }
}

function evaluate(pos){
  const b=pos.b;let score=0,material=0;
  for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}const p=b[sq];if(p){const t=Math.abs(p);if(t!==P&&t!==K)material+=VALUE[t];}}
  const endgame=material<=2400;
  for(let sq=0;sq<128;sq++){
    if(sq&0x88){sq+=7;continue;}
    const p=b[sq];if(!p)continue;const t=Math.abs(p),white=p>0,rank=sq>>4,file=sq&7,index=(white?7-rank:rank)*8+file;
    const value=t===K?(endgame?KING_END[index]:PST[K][index]):VALUE[t]+PST[t][index];
    score+=white?value:-value;
  }
  return pos.side===WHITE?score:-score;
}
function order(pos,moves){
  const b=pos.b;
  return moves.map(m=>{const victim=Math.abs(b[moveTo(m)])||(moveFlag(m)&1?P:0),attacker=Math.abs(b[moveFrom(m)]);return [m,(victim?10*VALUE[victim]-VALUE[attacker]+1000:0)+(movePromo(m)?VALUE[movePromo(m)]:0)];}).sort((x,y)=>y[1]-x[1]||x[0]-y[0]).map(x=>x[0]);
}
function quiesce(pos,alpha,beta,ply,ctx){
  ctx.nodes++;
  if(ctx.nodes>ctx.limit)return evaluate(pos);
  const stand=evaluate(pos);if(stand>=beta)return stand;if(stand>alpha)alpha=stand;
  for(const m of order(pos,pos.pseudo(true))){
    const mover=pos.side;pos.make(m);
    if(pos.attacked(pos.king[mover===WHITE?0:1],-mover)){pos.unmake();continue;}
    const score=-quiesce(pos,-beta,-alpha,ply+1,ctx);pos.unmake();
    if(score>=beta)return score;if(score>alpha)alpha=score;
  }
  return alpha;
}
function search(pos,depth,alpha,beta,ply,ctx){
  ctx.nodes++;
  if(pos.half>=100)return 0;
  const inCheck=pos.inCheck();if(inCheck&&ply<10)depth++;
  if(depth<=0)return ctx.quiet?quiesce(pos,alpha,beta,ply,ctx):evaluate(pos);
  let legal=0,best=-MATE;
  for(const m of order(pos,pos.pseudo())){
    const mover=pos.side;pos.make(m);
    if(pos.attacked(pos.king[mover===WHITE?0:1],-mover)){pos.unmake();continue;}
    legal++;const score=-search(pos,depth-1,-beta,-alpha,ply+1,ctx);pos.unmake();
    if(score>best)best=score;if(score>alpha)alpha=score;if(alpha>=beta)break;
  }
  if(!legal)return inCheck?-MATE+ply:0;
  return best;
}
const hashSeed=text=>{let h=2166136261;for(const ch of String(text)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return h>>>0;};
const random=seed=>{let a=seed>>>0;a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};

export const LEVELS=[null,
 {depth:1,quiet:false,margin:240,limit:2000,name:'见习对手'},
 {depth:2,quiet:false,margin:110,limit:20000,name:'初级对手'},
 {depth:2,quiet:true,margin:30,limit:150000,name:'中级对手'},
 {depth:3,quiet:true,margin:10,limit:250000,name:'高级对手'},
 {depth:4,quiet:true,margin:0,limit:500000,name:'大师对手'}];
export const COACH_DEPTH=[0,4,5,5];

function rootScores(pos,{depth,quiet,limit,margin}){
  const scores=[];let best=-Infinity;
  for(const m of order(pos,pos.legal())){
    const ctx={nodes:0,quiet,limit};pos.make(m);
    const window=margin?-Infinity:best-1;
    const score=-search(pos,depth-1,-MATE*2,margin?MATE*2:-window,1,ctx);
    pos.unmake();scores.push([m,score]);if(score>best)best=score;
  }
  return {scores,best};
}
export function pickMove(chess,{level=1,seed='seed'}){
  const params=LEVELS[Math.max(1,Math.min(5,level))],pos=new Position().setFen(chess.fen());
  const legal=pos.legal();if(!legal.length)return null;
  const {scores,best}=rootScores(pos,params);
  const pool=scores.filter(([,s])=>s>=best-params.margin).map(([m])=>m).sort((a,b)=>a-b);
  const choice=pool[Math.floor(random(hashSeed(`${seed}:${chess.history.length}`))*pool.length)];
  return uciOf(choice);
}
export function coachMove(chess,tier=1){
  const pos=new Position().setFen(chess.fen()),legal=pos.legal();if(!legal.length)return null;
  const depth=COACH_DEPTH[Math.max(1,Math.min(3,tier))],ctx={nodes:0,quiet:true,limit:4000000};
  let best=-Infinity,bestMove=legal[0];
  for(const m of order(pos,legal)){
    pos.make(m);const score=-search(pos,depth-1,-MATE*2,-Math.max(best,-MATE*2)+1,1,ctx);pos.unmake();
    if(score>best){best=score;bestMove=m;}
  }
  return {uci:uciOf(bestMove),score:best};
}

export class Chess{
  constructor(fen=START_FEN){this.pos=new Position().setFen(fen);this.initial=fen;this.history=[];this.keys=[this.pos.key()];}
  get turn(){return this.pos.side;}
  fen(){return this.pos.fen();}
  pieceAt(name){const p=this.pos.b[squareIndex(name)];return p?{color:p>0?'w':'b',type:TYPE_LETTERS[Math.abs(p)]}:null;}
  inCheck(){return this.pos.inCheck();}
  moves(){return this.pos.legal().map(m=>({from:squareName(moveFrom(m)),to:squareName(moveTo(m)),promo:movePromo(m)?TYPE_LETTERS[movePromo(m)]:null,uci:uciOf(m)}));}
  kingSquare(color){return squareName(this.pos.king[color==='w'?0:1]);}
  attackedBy(color){
    const out=new Set(),by=color==='w'?WHITE:BLACK;
    for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}if(this.pos.attacked(sq,by))out.add(squareName(sq));}
    return out;
  }
  hanging(color){
    const side=color==='w'?WHITE:BLACK,out=[],b=this.pos.b;
    for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}const p=b[sq];if(p*side>0&&Math.abs(p)!==K&&this.pos.attacked(sq,-side)&&(!this.pos.attacked(sq,side)||VALUE[Math.abs(p)]>=500))out.push(squareName(sq));}
    return out;
  }
  status(){
    const legal=this.pos.legal();
    if(!legal.length)return this.pos.inCheck()?{over:true,result:'checkmate',winner:-this.pos.side}:{over:true,result:'stalemate',winner:0};
    if(this.pos.insufficient())return {over:true,result:'material',winner:0};
    if(this.pos.half>=100)return {over:true,result:'fifty',winner:0};
    const key=this.keys[this.keys.length-1];
    if(this.keys.filter(k=>k===key).length>=3)return {over:true,result:'repetition',winner:0};
    return {over:false,result:null,winner:0};
  }
  san(m,legal){
    const b=this.pos.b,from=moveFrom(m),to=moveTo(m),flag=moveFlag(m),type=Math.abs(b[from]);
    if(flag&2)return 'O-O';if(flag&4)return 'O-O-O';
    const capture=b[to]||flag&1,target=squareName(to);let text='';
    if(type===P){text=capture?'abcdefgh'[from&7]+'x'+target:target;if(movePromo(m))text+='='+TYPE_LETTERS[movePromo(m)].toUpperCase();return text;}
    const rivals=legal.filter(o=>o!==m&&moveTo(o)===to&&Math.abs(b[moveFrom(o)])===type);
    let tag='';if(rivals.length){const sameFile=rivals.some(o=>(moveFrom(o)&7)===(from&7)),sameRank=rivals.some(o=>(moveFrom(o)>>4)===(from>>4));tag=!sameFile?'abcdefgh'[from&7]:!sameRank?String((from>>4)+1):squareName(from);}
    return TYPE_LETTERS[type].toUpperCase()+tag+(capture?'x':'')+target;
  }
  move(input){
    const uci=typeof input==='string'?input:input.from+input.to+(input.promo||'');
    const legal=this.pos.legal(),m=legal.find(x=>uciOf(x)===uci);if(!m)return null;
    const b=this.pos.b,from=moveFrom(m),to=moveTo(m),flag=moveFlag(m),piece=b[from],color=piece>0?'w':'b';
    const captured=flag&1?-piece:b[to],san=this.san(m,legal);
    this.pos.make(m);this.keys.push(this.pos.key());
    const status=this.status(),check=this.pos.inCheck();
    const record={uci,from:squareName(from),to:squareName(to),piece:TYPE_LETTERS[Math.abs(piece)],color,capture:captured?TYPE_LETTERS[Math.abs(captured)]:null,promo:movePromo(m)?TYPE_LETTERS[movePromo(m)]:null,castle:flag&2?'K':flag&4?'Q':null,ep:!!(flag&1),check,mate:status.result==='checkmate',san:san+(status.result==='checkmate'?'#':check?'+':'')};
    this.history.push(record);return record;
  }
  undo(){
    if(!this.history.length)return null;
    this.pos.unmake();this.keys.pop();return this.history.pop();
  }
}

export function perft(fen,depth){
  const pos=new Position().setFen(fen);
  const walk=d=>{if(!d)return 1;let n=0;for(const m of pos.legal()){pos.make(m);n+=walk(d-1);pos.unmake();}return n;};
  return walk(depth);
}
export function replayMoves(moves,fen=START_FEN){
  const game=new Chess(fen);
  for(const uci of moves)if(!game.move(uci))return null;
  return game;
}
