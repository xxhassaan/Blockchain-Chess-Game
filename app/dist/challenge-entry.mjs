import {challengeView,challengeReadiness} from './rules.mjs';

export function challengeEntry(s,now=Date.now()){
 const view=challengeView(s,now),readiness=challengeReadiness(s,view.plan.id),issues=[];
 if(view.needsRebuild)issues.push({kind:'round',text:`这轮已结算过奖励。新一轮后可挑战今日第 ${view.stage} 阶段，已经领到的 CRN 会保留。`});
 if(view.status==='claimed')issues.push({kind:'quota',text:'今天五个阶段已全部领奖。北京时间明天 00:00 重置阶段进度，新的奖励仍需新一轮。'});
 else if(view.status==='expired')issues.push({kind:'retry',text:'上次挑战超时未完成，可以保留装备重新挑战，重置倒计时与本次对局。'});
 else if(view.status==='failed')issues.push({kind:'retry',text:'上次对局没有达成全部目标，可以保留装备重新挑战，重置倒计时与本次对局。'});
 else if(view.status==='active')issues.push({kind:'active',text:'本轮挑战正在计时。也可选择重新开始：装备保留，倒计时与对局归零。'});
 else if(view.status==='completed')issues.push({kind:'completed',text:'本轮已在时限内达标，请返回挑战面板领取奖励，无需再次开始。'});
 if(!readiness.ready)issues.push({kind:'gear',text:'装备还没有准备好，请按下方清单补齐。'});
 if(!view.canFitToday&&['ready','active','expired','failed'].includes(view.status))issues.push({kind:'time',text:`今天剩余时间不足以完整挑战本阶段（需 ${view.plan.seconds/60} 分钟），北京时间 00:00 后可开启新一天的阶段。`});
 const canStart=view.status==='ready'&&!view.needsRebuild&&readiness.ready&&view.canFitToday;
 const canRetry=['active','expired','failed'].includes(view.status)&&!view.needsRebuild&&readiness.ready&&view.retrySeconds>0;
 const startLabel=canRetry?'重新开始挑战':canStart?'确认开始计时':view.status==='completed'?'已达标，返回领取奖励':issues.some(i=>i.kind==='quota')?'今日五阶段已完成':issues.some(i=>i.kind==='time')?'今日时间不足':view.needsRebuild?'需先开启新一轮':'需先完成装备准备';
 return {view,readiness,issues,canStart,canRetry,canBegin:canStart||canRetry,startLabel};
}
