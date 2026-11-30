const $=id=>document.getElementById(id);
let round=0,level=1,order=[],task=0,streams={},started=0,timer=null,correct=0,attempts=0,results={},locked=false,total=0,activeKeys=[];
const definitions={
 numbers:{name:"Number patterns",desc:"Find the rule in a changing sequence"},
 shapes:{name:"Shape patterns",desc:"Spot changes in shape, order and rotation"},
 maths:{name:"Maths patterns",desc:"Follow a changing calculation"},
 colours:{name:"Colour sequences",desc:"Predict the next colour in a visual pattern"},
 confusion:{name:"Colour Confusion",desc:"Choose the colour named by the word, not its ink colour"},
 logic:{name:"Logic & reasoning",desc:"Work out a letter or symbol sequence"}
};
const levelInfo={
 1:{keys:["numbers","shapes"],tasks:8,desc:"Two activities · 8 tasks · A gentle introduction to switching and batching"},
 2:{keys:["numbers","shapes","maths"],tasks:12,desc:"Three activities · 12 tasks · Introduces changing calculation rules"},
 3:{keys:["numbers","shapes","maths","colours"],tasks:16,desc:"Four activities · 16 tasks · Adds visual colour sequences"},
 4:{keys:["numbers","shapes","maths","colours","confusion"],tasks:20,desc:"Five activities · 20 tasks · Adds Colour Confusion and sharper attention demands"},
 5:{keys:["numbers","shapes","maths","colours","confusion","logic"],tasks:24,desc:"Six activities · 24 tasks · The full challenge, including logic and reasoning"}
};
const fmt=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function numericOptions(answer,step=3){let vals=[answer,answer+step,answer-step,answer+step*2];return shuffle([...new Set(vals)].map(String)).slice(0,4)}
function makeNumeric(){
 const type=pick(["add","subtract","multiply","alternate","growing"]);
 let start=Math.floor(Math.random()*7)+3, vals=[start], a=pick([2,3,4,5,6]),b=pick([2,3,4,5]);
 for(let i=0;i<7;i++){
  let prev=vals.at(-1),next;
  if(type==="add")next=prev+a;
  else if(type==="subtract")next=prev+a;
  else if(type==="multiply")next=prev*2;
  else if(type==="alternate")next=i%2===0?prev+a:prev*2;
  else next=prev+a*(i+1);
  vals.push(next);
 }
 if(type==="subtract"){vals=[start+7*a];for(let i=0;i<7;i++)vals.push(vals.at(-1)-a)}
 return {values:vals,answer:i=>vals[i+4],display:i=>vals.slice(i,i+4).join("   "),options:i=>numericOptions(vals[i+4],Math.max(2,a))}
}
const shapePool=["○","▲","□","◆","●","△","◇","■","⬟","✦"];
function makeShapes(){
 const pool=shuffle(shapePool).slice(0,4),type=pick(["cycle","alternateFill","growing"]);
 const vals=Array.from({length:8},(_,i)=>type==="cycle"?pool[i%4]:type==="alternateFill"?pool[i%2]+(i%2?"":" "):pool[(i*2+Math.floor(i/2))%4]);
 return {values:vals,answer:i=>vals[i+4],display:i=>vals.slice(i,i+4).join("   "),options:i=>shuffle([vals[i+4],...shuffle(shapePool.filter(x=>x!==vals[i+4])).slice(0,3)])}
}
function makeMaths(){
 const type=pick(["doubleAdd","multiplyAdd","addMultiply","squareStep"]),start=pick([2,3,4,5]),vals=[start];
 for(let i=0;i<7;i++){let p=vals.at(-1),n;
  if(type==="doubleAdd")n=i%2===0?p*2:p+pick([3,4,5]);
  else if(type==="multiplyAdd")n=i%2===0?p*2:p+5;
  else if(type==="addMultiply")n=i%2===0?p+3:p*2;
  else n=p+(i+2);
  vals.push(n);
 }
 return {values:vals,answer:i=>vals[i+4],display:i=>vals.slice(i,i+4).join("   "),options:i=>numericOptions(vals[i+4],3)}
}
function makeColours(){
 const palette=["#e34b4b","#3478d4","#24a36a","#e4ad24","#8c58c8","#e77b28"];
 const names=["Red","Blue","Green","Yellow","Purple","Orange"],chosen=shuffle(palette).slice(0,3),type=pick(["abc","aabb","abcc"]);
 const vals=Array.from({length:8},(_,i)=>type==="abc"?chosen[i%3]:type==="aabb"?chosen[Math.floor(i/2)%2]:chosen[i<2?0:i<5?1:2]);
 const label=c=>names[palette.indexOf(c)];
 return {values:vals,answer:i=>label(vals[i+4]),display:i=>vals.slice(i,i+4).map(c=>`<span class="colour-dot" style="background:${c}" aria-label="${label(c)}"></span>`).join(" "),options:i=>shuffle([vals[i+4],...shuffle(palette.filter(c=>c!==vals[i+4])).slice(0,3)]).map(label)}
}
function makeConfusion(){
 const names=["RED","BLUE","GREEN","YELLOW","PURPLE","ORANGE"],ink=["#d43d3d","#2868bd","#208b55","#c99a13","#8051b5","#df7021"];
 const word=pick(names),inkIndex=Math.floor(Math.random()*names.length),inkColour=ink[inkIndex];
 const distractors=shuffle(names.filter(x=>x!==word)).slice(0,3);
 return {special:true,word,inkColour,answer:word,display:()=>`<span style="color:${inkColour};font-size:clamp(30px,7vw,54px)">${word}</span>`,options:()=>shuffle([word,...distractors])}
}
function makeLogic(){
 const type=pick(["letters","squares","steps"]),start=Math.floor(Math.random()*3)+1,vals=[];
 for(let i=0;i<8;i++){
  if(type==="letters"){let code=65+start+i*(i+2);vals.push(String.fromCharCode(65+(code-65)%26))}
  else if(type==="squares")vals.push((start+i)*(start+i));
  else vals.push(start+i*3);
 }
 return {values:vals,answer:i=>vals[i+4],display:i=>vals.slice(i,i+4).join("   "),options:i=>typeof vals[i+4]==="string"?shuffle([vals[i+4],...["A","B","C","D","E","F","G","H","I","J"].filter(x=>x!==vals[i+4]).slice(0,3)]):numericOptions(vals[i+4],5)}
}
const makers={numbers:makeNumeric,shapes:makeShapes,maths:makeMaths,colours:makeColours,confusion:makeConfusion,logic:makeLogic};
function buildStreams(){const o={};activeKeys.forEach(k=>o[k]=makers[k]());return o}
function updatePreview(){
 level=Number($("level-select").value);const info=levelInfo[level];$("level-description").textContent=info.desc;
 $("activity-preview").innerHTML=info.keys.map((k,i)=>`<div class="activity-card"><span>${String(i+1).padStart(2,"0")}</span><h3>${definitions[k].name}</h3><p>${definitions[k].desc}</p></div>`).join("");
 $("start").textContent=`Start Level ${level} · Switching round`;
}
function begin(r){
 round=r;task=0;correct=0;attempts=0;locked=false;activeKeys=levelInfo[level].keys;total=levelInfo[level].tasks;streams=buildStreams();
 order=r===0?Array.from({length:4},()=>activeKeys).flat():activeKeys.flatMap(k=>Array(4).fill(k));
 started=Date.now();clearInterval(timer);timer=setInterval(()=>$("clock").textContent=fmt(Math.floor((Date.now()-started)/1000)),250);
 ["intro","round-result","final-result"].forEach(id=>$(id).classList.add("hidden"));$("game").classList.remove("hidden");$("counter").textContent=`Task 1 of ${total}`;$("clock").textContent="00:00";render();
}
function render(){
 if(task>=total){finish();return}
 locked=false;const key=order[task],s=streams[key],i=s.index;
 $("counter").textContent=`Task ${task+1} of ${total}`;$("progress").style.width=(task/total*100)+"%";
 $("activity-label").textContent=definitions[key].name;$("round-label").textContent=`Round ${round+1} · ${round===0?"Switching":"Batching"}`;
 $("task-title").textContent=key==="confusion"?"Which colour is the word?":key==="logic"?"Find the next step":"Continue the pattern";
 $("task-instruction").textContent=key==="confusion"?"Ignore the ink colour. Choose the colour named by the word.":key==="colours"?"Which colour comes next?":"Which item comes next?";
 $("pattern").innerHTML=s.special?s.display():s.display(i);
 $("choices").innerHTML="";$("feedback").textContent="";$("feedback").className="game-feedback";
 const options=s.options(s.index);
 options.forEach(value=>{const b=document.createElement("button");b.className="choice";b.type="button";b.textContent=value;b.addEventListener("click",()=>choose(String(value),b));$("choices").appendChild(b)});
}
function choose(value,button){
 if(locked)return;locked=true;attempts++;const key=order[task],s=streams[key],i=s.index,expected=String(s.special?s.answer:s.answer(i)),isCorrect=value===expected;
 if(isCorrect)correct++;
 [...$("choices").children].forEach(b=>{b.disabled=true;if(b.textContent===expected)b.classList.add("correct")});
 if(!isCorrect)button.classList.add("wrong");
 $("feedback").textContent=isCorrect?"Correct — nice work":`Not quite — the answer was ${expected}`;
 $("feedback").className="game-feedback "+(isCorrect?"good":"bad");
 if(!s.special)s.index++;else streams[key]=makers[key]();
 setTimeout(()=>{task++;render()},700);
}
function finish(){
 clearInterval(timer);const seconds=Math.floor((Date.now()-started)/1000),accuracy=Math.round(correct/attempts*100);
 results[round]={seconds,correct,attempts,accuracy};
 $("game").classList.add("hidden");$("round-result").classList.remove("hidden");
 $("round-heading").textContent=(round===0?"Switching":"Batching")+" round complete";
 $("round-message").textContent="Take a moment to think about how that round felt, as well as your time and accuracy";
 $("round-time").textContent=fmt(seconds);$("round-accuracy").textContent=accuracy+"%";$("round-correct").textContent=`${correct} / ${total}`;$("round-tasks").textContent=`${total} / ${total}`;
 if(round===1){$("round-result").classList.add("hidden");showFinal()}
}
function showFinal(){
 $("final-result").classList.remove("hidden");
 $("switch-time").textContent=fmt(results[0].seconds);$("switch-accuracy").textContent=`${results[0].correct} / ${total} correct · ${results[0].accuracy}% accuracy`;
 $("batch-time").textContent=fmt(results[1].seconds);$("batch-accuracy").textContent=`${results[1].correct} / ${total} correct · ${results[1].accuracy}% accuracy`;
}
$("level-select").addEventListener("change",updatePreview);
$("start").addEventListener("click",()=>begin(0));$("next-round").addEventListener("click",()=>begin(1));
$("play-again").addEventListener("click",()=>{results={};$("final-result").classList.add("hidden");$("intro").classList.remove("hidden");updatePreview()});
updatePreview();
