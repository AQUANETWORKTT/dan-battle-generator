const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('node:assert/strict'),{chromium}=require('playwright-core'),sharp=require('sharp');
(async()=>{
 assert.equal(fs.readFileSync('lib/poster-export.ts','utf8'),fs.readFileSync('subagencies-space/lib/poster-export.ts','utf8'),'Both deployments use the same size cap');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.goto('about:blank');
  const code=ts.transpileModule(fs.readFileSync('lib/poster-export.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  await page.addScriptTag({content:'var exports={};var require=()=>({});'+code});
  assert(await page.evaluate(async()=>{const blob=new Blob(['small'],{type:'image/png'});return await exports.limitPosterPng(blob)===blob;}),'Under-limit files must remain byte-for-byte unchanged');
  const inputs=process.argv.slice(2);
  if(!inputs.length){const bytes=require('crypto').randomBytes(2160*3840*3);inputs.push(await sharp(bytes,{raw:{width:2160,height:3840,channels:3}}).png().toBuffer());}
  for(const input of inputs){const bytes=Buffer.isBuffer(input)?input:fs.readFileSync(input),before=await sharp(bytes).metadata();
   const output=await page.evaluate(async base64=>{const input=new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:'image/png'}),blob=await exports.limitPosterPng(input);return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve({size:blob.size,type:blob.type,data:reader.result});reader.readAsDataURL(blob)});},bytes.toString('base64'));
   const result=Buffer.from(output.data.split(',')[1],'base64'),after=await sharp(result).metadata();assert(result.length<=12_000_000);assert.equal(after.format,'png');assert(Math.abs(after.width/after.height-before.width/before.height)<.001);
   if(bytes.length<=12_000_000)assert(result.equals(bytes));
   if(!Buffer.isBuffer(input)&&bytes.length>12_000_000){fs.mkdirSync('outputs/whatsapp-posters',{recursive:true});fs.writeFileSync(path.join('outputs/whatsapp-posters',path.basename(input)),result);}
   console.log(JSON.stringify({file:Buffer.isBuffer(input)?'Synthetic detailed poster':path.basename(input),beforeBytes:bytes.length,afterBytes:result.length,beforeDimensions:[before.width,before.height],afterDimensions:[after.width,after.height]}));
  }
  console.log('PASS: actual browser PNG export, strict 12 MB cap, unchanged smaller files and preserved aspect ratio.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
