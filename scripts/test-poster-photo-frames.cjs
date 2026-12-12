const fs=require('fs'),path=require('path'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const cache=new Map();function load(file,mocks={}){file=path.resolve(file);if(cache.has(file))return cache.get(file);const exports={};cache.set(file,exports);vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,process,Buffer,URL,Request,Response,AbortSignal,Date,Map,Set,console,fetch:async()=>new Response(''),require:n=>n in mocks?mocks[n]:n.startsWith('.')?load(path.resolve(path.dirname(file),n+'.ts'),mocks):require(n)});return exports;}
(async()=>{
 const {photoFrameBounds}=load('lib/poster-photo-frame.ts');
 const frame={imageUrl:'data:image/png;base64,AA==',scale:120,offsetX:7,offsetY:-4},slot={x:100,y:200,width:300,height:300};
 assert.equal(JSON.stringify(photoFrameBounds(slot,frame)),JSON.stringify({left:77,top:166,width:360,height:360}));
 const model=load('lib/team-poster-model.ts'),prep=load('lib/team-poster-preparation-model.ts');
 const saved=model.createDefaultTemplate();saved.managerKey='manager@example.com';saved.elements.find(e=>e.id==='avatar-1').photoFrame=frame;
 const normalized=model.normalizeTemplate(JSON.parse(JSON.stringify(saved)));assert.equal(normalized.elements.find(e=>e.id==='avatar-1').photoFrame.imageUrl,frame.imageUrl);
 const snapshot=prep.makePosterSnapshot('2026-11-29',[{creator_username:'alice',stat_date:'2026-11-29',diamonds:100,manager_email:'manager@example.com'}],[{name:'team-poster-one',template_json:saved}],{},[],{});
 assert.equal(snapshot.posters[0].template.elements.find(e=>e.id==='avatar-1').photoFrame.imageUrl,frame.imageUrl,'Filling daily results preserves frames');
 const {createPosterRenderer}=load('lib/team-poster-renderer.ts',{'server-only':{},'node:dns/promises':{lookup:async()=>[{address:'8.8.8.8'}]}});
 const sharp=require('sharp'),{chromium}=require('playwright-core');
 const png=async svg=>'data:image/png;base64,'+(await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64');
 const avatar=await png('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>');
 const border=await png('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><circle cx="60" cy="60" r="50" fill="none" stroke="lime" stroke-width="20"/></svg>');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const render=createPosterRenderer(browser,{alice:avatar});
  const result=await render({backgroundUrl:'',elements:[{id:'avatar-1',kind:'avatar',x:100,y:100,width:100,height:100,value:'alice',photoFrame:{imageUrl:border,scale:120,offsetX:0,offsetY:0}}]});
  const {data,info}=await sharp(result.png).raw().toBuffer({resolveWithObject:true});const pixel=(x,y)=>[...data.subarray((y*info.width+x)*info.channels,(y*info.width+x)*info.channels+3)];
  assert.deepEqual(pixel(150,150),[255,0,0],'Transparent centre keeps the photo visible');assert.deepEqual(pixel(150,101),[0,255,0],'Frame hides the photo edge');assert.deepEqual(pixel(150,95),[0,255,0],'Frame extends beyond the clipped photo');
  const tallBorder=await png('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="240"><circle cx="60" cy="120" r="40" fill="none" stroke="lime" stroke-width="10"/></svg>');
  const tall=await render({backgroundUrl:'',elements:[{id:'avatar-1',kind:'avatar',x:100,y:100,width:100,height:100,value:'alice',photoFrame:{imageUrl:tallBorder,scale:120,offsetX:0,offsetY:0}}]});
  const tallRaw=await sharp(tall.png).raw().toBuffer({resolveWithObject:true}),at=(x,y)=>[...tallRaw.data.subarray((y*tallRaw.info.width+x)*tallRaw.info.channels,(y*tallRaw.info.width+x)*tallRaw.info.channels+3)];
  assert.deepEqual(at(130,150),[0,255,0],'Tall PNG keeps its natural circular geometry');assert.deepEqual(at(110,150),[255,0,0],'Tall frame is not stretched to fill the full width');
  fs.mkdirSync('tmp/photo-frame-test',{recursive:true});fs.writeFileSync('tmp/photo-frame-test/rendered.png',result.png);
 }finally{await browser.close();}
 console.log('PASS: frame positioning, template persistence, prepared snapshot preservation and actual exported PNG layering/transparency.');
})().catch(e=>{console.error(e);process.exitCode=1;});


