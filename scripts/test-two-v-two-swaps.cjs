const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const helper={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/two-v-two-state.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:helper,Map});
const initial={home1:'A',home2:'B',away1:'C',away2:'D',image1:'photo-A',image2:'photo-B',image3:'photo-C',image4:'photo-D',date:'Tomorrow',time:'8 PM'};
const valid=s=>{for(const [name,image] of [['home1','image1'],['home2','image2'],['away1','image3'],['away2','image4']])assert(s[image].endsWith(s[name]),`${name} must keep its own photo`);assert.equal(s.date,'Tomorrow');assert.equal(s.time,'8 PM');};
(async()=>{
 for(const file of ['app/generator/BattleGenerator.tsx','app/atlas/generator/AtlasGenerator.tsx']){
  const text=fs.readFileSync(file,'utf8'),source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),functions={};
  function walk(node){if(ts.isFunctionDeclaration(node)&&node.name&&['swapTwoVTwoOpponents','swapTwoVTwoSides','autoFillTwoVTwoAvatar'].includes(node.name.text))functions[node.name.text]=node.getText(source);ts.forEachChild(node,walk);}walk(source);
  let state={...initial},resolve;const tracker=helper.twoVTwoPhotoRequests(),context={...helper,twoVTwoBattle:{...initial},twoVTwoRequests:{current:tracker},setTwoVTwoBattle:update=>{state=update(state);},fetchTikTokAvatar:()=>new Promise(r=>resolve=r)};
  vm.createContext(context);for(const code of Object.values(functions))vm.runInContext(ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
  for(let i=0;i<100;i++){context.swapTwoVTwoOpponents();valid(state);context.swapTwoVTwoSides();valid(state);}assert.equal(JSON.stringify(state),JSON.stringify(initial));
  const pending=context.autoFillTwoVTwoAvatar('image1','A');context.swapTwoVTwoSides();resolve('refreshed-A');await pending;assert.equal(state.away1,'A');assert.equal(state.image3,'refreshed-A');assert.equal(state.image1,'photo-C');assert.equal(new Set([state.image1,state.image2,state.image3,state.image4]).size,4);
  state={...initial};const stale=context.autoFillTwoVTwoAvatar('image1','A');state={...state,image1:'uploaded-A'};resolve('old-A');await stale;assert.equal(state.image1,'uploaded-A');
  state={...initial};const old=context.autoFillTwoVTwoAvatar('image1','A'),oldResolve=resolve,newer=context.autoFillTwoVTwoAvatar('image1','A'),newResolve=resolve;newResolve('new-A');await newer;oldResolve('old-A');await old;assert.equal(state.image1,'new-A');
  state={...initial};const cleared=context.autoFillTwoVTwoAvatar('image1','A');tracker.reset();resolve('expired-A');await cleared;assert.equal(state.image1,'photo-A');
 }
 assert(fs.readFileSync('app/manager/posters/page.tsx','utf8').includes("@/app/generator/BattleGenerator"),'Manager portals must use the patched shared generator');
 console.log('PASS: both generators keep four paired creators through repeated swaps, late photo arrivals follow moved names, manual uploads/newer requests win, cleared requests are ignored; manager portals reuse the fix.');
})().catch(e=>{console.error(e);process.exitCode=1;});
