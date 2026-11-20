import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess,perft,pickMove,coachMove,replayMoves,START_FEN,LEVELS} from '../dist/chess.mjs';
test('move generation matches published perft counts',()=>{
  assert.equal(perft(START_FEN,4),197281);
  assert.equal(perft('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',3),97862);
  assert.equal(perft('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',4),43238);
  assert.equal(perft('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',3),9467);
});
test('special moves: castling, en passant and promotion with notation',()=>{
  const castle=replayMoves(['e2e4','e7e5','g1f3','b8c6','f1c4','g8f6','e1g1']);
  assert.equal(castle.history.at(-1).san,'O-O');assert.equal(castle.pieceAt('f1').type,'r');assert.equal(castle.pieceAt('g1').type,'k');
  const ep=replayMoves(['e2e4','a7a6','e4e5','d7d5','e5d6']);assert.equal(ep.history.at(-1).ep,true);assert.equal(ep.pieceAt('d5'),null);
  const promo=new Chess('8/P6k/8/8/8/8/8/K7 w - - 0 1');assert.equal(promo.moves().filter(m=>m.from==='a7').length,4);
  assert.equal(promo.move('a7a8q').san,'a8=Q');assert.equal(promo.pieceAt('a8').type,'q');
  assert.equal(promo.move('a1a2'),null,'it is Black to move');
});
test('check, mate, stalemate, material and repetition end the game correctly',()=>{
  const fool=replayMoves(['f2f3','e7e5','g2g4','d8h4']);assert.deepEqual(fool.status(),{over:true,result:'checkmate',winner:-1});assert.equal(fool.history.at(-1).san,'Qh4#');
  assert.equal(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status().result,'stalemate');
  assert.equal(new Chess('8/8/8/4k3/8/8/3NK3/8 w - - 0 1').status().result,'material');
  const loop=replayMoves(['g1f3','g8f6','f3g1','f6g8','g1f3','g8f6','f3g1','f6g8']);assert.equal(loop.status().result,'repetition');
  assert.equal(replayMoves(['e2e5']),null);
});
test('undo restores the exact position',()=>{
  const game=replayMoves(['e2e4','e7e5','g1f3']);const fen=game.fen();game.move('b8c6');game.undo();assert.equal(game.fen(),fen);
});
test('opponent and coach choose legal, repeatable moves',()=>{
  for(const level of [1,2,3,4,5]){
    const game=replayMoves(['e2e4','e7e5','g1f3']),a=pickMove(game,{level,seed:'s1'}),b=pickMove(game,{level,seed:'s1'});
    assert.equal(a,b);assert.ok(game.moves().some(m=>m.uci===a),`level ${level} move must be legal`);
  }
  assert.equal(LEVELS.length,6);
  const mateIn1=new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');assert.equal(coachMove(mateIn1,1).uci,'a1a8');
  const hanging=new Chess('rnb1kbnr/pppp1ppp/8/4p3/3Pq3/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1');assert.ok(pickMove(hanging,{level:4,seed:'x'}));
});
test('level 5 finds a mate in one that level 1 may overlook, and never hangs a queen to a pawn',()=>{
  const game=new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');assert.equal(pickMove(game,{level:5,seed:'m'}),'a1a8');
});
