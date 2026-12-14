const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'..');
async function run(queueType,purpose,expectedTab){
 let started=0,opened=null;
 const window={addEventListener(){},DLMVitalsReading:{open(){}},DLMClinicalCare:{render:async args=>{opened={journeyId:args.journeyId,tab:args.initialTab,data:args.data}}}};
 const sandbox={window,document:{},console,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},DLMQueueApi:{startClinical:async()=>{started++}},api:async url=>({id:7,journey_number:'JRN00000007',purpose}),toast(){},cleanErr:e=>String(e)};
 vm.runInNewContext(fs.readFileSync(path.join(root,'frontend/Queue/Queue.js'),'utf8'),sandbox,{filename:'Queue.js'});
 const result=await window.DLMQueue.routeDoctor({queue_type:queueType,journey_purpose:purpose,journey_id:7,activity_id:3,patient_id:5,doctor_id:2,status:'WAITING'},{start:true});
 assert.strictEqual(result,true);assert.strictEqual(started,1);assert.deepStrictEqual(JSON.parse(JSON.stringify(opened)),{journeyId:'7',tab:expectedTab,data:{id:7,journey_number:'JRN00000007',purpose}});
 console.log(`PASS ${queueType}/${purpose} routes to ${expectedTab} after starting existing Journey activity`);
}
(async()=>{await run('CONSULTATION','CONSULTATION','history');await run('PROCEDURE','PROCEDURE','procedures');console.log('2 queue route integration smoke checks passed.')})().catch(e=>{console.error(e);process.exit(1)});
