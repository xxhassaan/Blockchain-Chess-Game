export function trace(s,op,args=[]){if(s.proof?.events)s.proof.events.push({op,args});}
export function enableTrace(s,checkpoint=null){
  s.proof={version:1,initial:{roundId:s.round.id,serial:s.roundSerial,createdAt:s.round.startedAt,checkpoint,assets:s.assets.map(a=>({id:a.id,modelId:a.modelId})),claimedStages:s.daily?.stageClaims?.length||0},events:[]};
  return s.proof;
}
