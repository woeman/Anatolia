// Plays the guided mode (guided/index.html) headlessly in jsdom.
// Usage: NODE_PATH=<dir with jsdom> node tests/guided-sim.js [games]
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','guided','index.html'),'utf8');
const GAMES=+process.argv[2]||40;
function make(seed){const errors=[];const store={};
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.GUIDED_FAST=1;w.GUIDED_SEED=seed;
  Object.defineProperty(w,'localStorage',{value:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}});
  w.addEventListener('error',e=>errors.push(e.message))}});
 dom.virtualConsole.on('jsdomError',e=>errors.push(e.message));
 return {w:dom.window,errors,store};}
const tick=()=>new Promise(r=>setTimeout(r,0));
async function idle(w){for(let k=0;k<2000&&w.VG.busy;k++)await tick();for(let k=0;k<5;k++)await tick();}
function click(w,sel){const b=w.document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();}
function mainBtn(w){return w.document.querySelector('#acts .btn.main')}
async function play(seed,policy){
 const {w,errors,store}=make(seed);const d=w.document;await tick();
 if(!d.getElementById('title').classList.contains('on'))errors.push('title not shown');
 click(w,'#play');click(w,'#begin');
 // tutorial
 const say=()=>d.getElementById('say').textContent;
 if(!/Karbala/.test(say()))errors.push('tut1 text: '+say());
 w.VG.tap(5); if(w.VG.S.tut!==1)errors.push('tut accepted wrong tap');
 w.VG.tap(12); if(!/Settle/.test(mainBtn(w).textContent))errors.push('tut2 button');
 mainBtn(w).click();await idle(w);
 if(w.VG.S.own[12]!==0)errors.push('Karbala not settled');
 w.VG.tap(11); mainBtn(w).click();await idle(w);
 if(w.VG.S.tr[11]!==5)errors.push('Babil not trained');
 if(!/End turn/.test(mainBtn(w).textContent))errors.push('tut5 button');
 mainBtn(w).click();await idle(w);
 if(w.VG.S.turn!==2)errors.push('turn not 2');
 if(!/Do it for me/.test(say()))errors.push('intro missing: '+say());
 let steps=0;
 while(!w.VG.S.over&&steps<200){steps++;
  if(policy==='guide'){mainBtn(w).click();}
  else if(policy==='idle'){w.VG.endTurn();}
  else{ // random taps then a random button
   if(Math.random()<.25){w.VG.endTurn();await idle(w);continue;}
   w.VG.tap(Math.floor(Math.random()*19));const bs=[...d.querySelectorAll('#acts .btn')].filter(b=>!b.disabled);bs[Math.floor(Math.random()*bs.length)].click();}
  await idle(w);
 }
 const S=w.VG.S;await new Promise(r=>setTimeout(r,5));
 const endOn=d.getElementById('end').classList.contains('on');
 if(!endOn)errors.push('end screen not shown');
 if(store['vassalia.guided.v1'])errors.push('save not cleared at end');
 return {won:S.won,turn:S.turn,land:S.own.filter(o=>o===0).length,battles:S.battles,errors,title:d.getElementById('etitle').textContent};
}
(async()=>{
 for(const policy of ['guide','random','idle']){
  const n=policy==='guide'?GAMES:Math.ceil(GAMES/4);let wins=0,turns=0,errs=0;const titles={};
  for(let i=0;i<n;i++){const r=await play(1000+i,policy);wins+=r.won;turns+=r.turn;titles[r.title]=(titles[r.title]||0)+1;
   if(r.errors.length){errs++;if(errs<4)console.log(policy,'seed',1000+i,r.errors.slice(0,4));}}
  console.log(`${policy}: ${n} games, won ${wins}, average end turn ${(turns/n).toFixed(1)}, games with errors ${errs}`,JSON.stringify(titles));
 }
})();
