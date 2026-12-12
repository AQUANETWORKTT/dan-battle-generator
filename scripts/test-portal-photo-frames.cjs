const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,Number,Math,require:n=>n in deps?deps[n]:require(n)});return exports;}
const mainBounds=load('lib/poster-photo-frame.ts'),subBounds=load('subagencies-space/lib/poster-photo-frame.ts');
const main=load('app/generator/PhotoFrame.tsx',{'@/lib/poster-photo-frame':mainBounds}),sub=load('subagencies-space/lib/PhotoFrameOverlay.tsx',{'./poster-photo-frame':subBounds});
for(const element of [{x:70,y:100,width:300,height:300},{x:70,y:100,width:300,height:300,photoFrame:{imageUrl:'https://example.com/transparent-frame.png',scale:115,offsetX:5,offsetY:-8}}]){
 const output=renderToStaticMarkup(main.PhotoFrameOverlay({element})),other=renderToStaticMarkup(sub.PhotoFrameOverlay({element}));assert.equal(other,output,'Separate portal produces the same saved overlay and geometry');
 if(element.photoFrame){assert(output.includes('crossorigin="anonymous"'));assert(output.includes('pointer-events:none'));assert(output.includes('object-fit:contain'));assert(output.includes('object-position:center'));assert(output.includes('width:345px'));assert(output.includes(element.photoFrame.imageUrl));}else assert.equal(output,'');
}
console.log('PASS: First Class/owners and separate agency portals render identical PNG frames; old unframed templates stay unchanged.');
