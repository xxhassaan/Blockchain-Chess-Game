import {Chess,pickMove,coachMove,START_FEN} from './chess.mjs';
self.onmessage=event=>{
  const {id,kind,moves,level,seed,tier}=event.data;
  try{
    const chess=new Chess(START_FEN);for(const m of moves)if(!chess.move(m))throw Error('Invalid game.');
    self.postMessage({id,result:kind==='hint'?coachMove(chess,tier):pickMove(chess,{level,seed})});
  }catch(error){self.postMessage({id,error:String(error?.message||error)});}
};
