const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('finance keeps closed imports, new sessions and cash advances without counting advances twice',()=>{
 const w={};vm.runInNewContext(fs.readFileSync(require.resolve('../offline-journal-v786.js'),'utf8'),{window:w,document:{}});
 const {financeDays,financeTotal}=w.UnvrslOfflineJournalV786,d='2026-12-18';
 const bag=financeDays({daySummaries:[{date:d,done:2,skips:1,accrued:1650,received:500}],sessions:[
  {date:d,status:'done',locked:true,accruedCents:90000},{date:d,status:'done',locked:true},{date:d,status:'skip',imported:true},
  {date:d,status:'done',accruedCents:74550},{date:d,status:'skip'},{date:d,status:'cancelled',accruedCents:90000}
 ],payments:[{date:d,amount:500,imported:true},{date:d,amount:1500,kind:'advance'},{date:d,amount:0,advanceUsed:1000}]},d,d);
 a.deepEqual(JSON.parse(JSON.stringify(financeTotal(bag.values()))),{done:3,accrued:239550,received:200000,advances:150000,average:79850});
});
