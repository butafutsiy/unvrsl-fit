'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../workout-domain.js');
function setup(){
 const p={id:'scheduled',name:'Schedule',...D.generateCycle({weeks:2,daysPerWeek:3,periodizationMode:'none',flexibleSchedule:true,startDate:'2026-12-07',trainingWeekdays:[0,2,4]})};
 const free={id:'free',name:'Free',...D.generateCycle({weeks:2,daysPerWeek:3,periodizationMode:'none',flexibleSchedule:true})};
 const st={programs:[p,free],sessions:[{id:'history',date:'2026-12-07',ended:1}],primaryProgramId:p.id};
 const window={st,toast(){},save(){},closeModal(){}},document={createElement:()=>({}),head:{appendChild(){}},getElementById:()=>null};
 vm.runInNewContext(fs.readFileSync(require.resolve('../calendar-planner.js'),'utf8'),{window,document,Date,setTimeout(){},confirm:()=>true});
 return {st,p,free,W:window,plan:date=>window.calendarPlanForDateV234(date)};
}
test('only explicit dated weekdays appear in the calendar; a free program remains undated',()=>{
 const t=setup();assert.equal(t.plan('2026-12-07').__calendar.source,'schedule');assert.equal(t.plan('2026-12-09').__calendar.dayIndex,1);assert.equal(t.plan('2026-12-08'),null);assert.equal(t.plan('2026-12-14').__calendar.weekIndex,1);assert.equal(t.plan('2026-12-21'),null);
});
test('calendar move preserves program and completed history, blocks collision and suppresses original date',()=>{
 const t=setup(),before=JSON.stringify(t.st.sessions),programs=JSON.stringify(t.st.programs);
 assert.equal(t.W.calendarPlannerMoveV637('2026-12-07','2026-12-09'),false);assert.equal(t.W.calendarPlannerMoveV637('2026-12-07','2026-02-30'),false);
 assert.equal(t.W.calendarPlannerMoveV637('2026-12-07','2026-12-08'),true);assert.equal(t.plan('2026-12-07'),null);assert.equal(t.plan('2026-12-08').__calendar.dayIndex,0);
 assert.equal(JSON.stringify(t.st.sessions),before);assert.equal(JSON.stringify(t.st.programs),programs);
 t.W.calendarPlannerDeleteV234('2026-12-09');assert.equal(t.plan('2026-12-09'),null);t.W.calendarPlannerRestoreV234('2026-12-09');assert.equal(t.plan('2026-12-09').__calendar.source,'schedule');
});
test('client cannot see an unassigned scheduled program',()=>{
 const t=setup();t.W.cloud={user:{id:'client'},profile:{role:'client'}};assert.equal(t.plan('2026-12-07'),null);t.p.cloudPlanId='assigned';t.W.clientHasActivePlan=id=>id==='assigned';assert.equal(t.plan('2026-12-07').__calendar.programId,'scheduled');
});
