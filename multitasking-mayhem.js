
const $=id=>document.getElementById(id);
let round=0,order=[],task=0,streams={},started=0,timer=null,correct=0,attempts=0,results={},locked=false;
const names={numbers:"Number patterns",shapes:"Shape patterns",maths:"Maths patterns"};
const fmt=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function buildStreams(r){
 const start=r===0?3:5;
 const nums=[start];for(let i=0;i<7;i++)nums.push(i%2===0?nums.at(-1)+4:nums.at(-1)*2);
 const maths=[r===0?2:3];for(let i=0;i<7;i++)maths.push(i%2===0?maths.at(-1)*2:maths.at(-1)+5);
 const shapeSets=[["○","▲","□","●","△","■","○","▲"],["◇","●","△","◆","○","▲","◇","●"]];
 return {
  numbers:{values:nums,index:0,answer:i=>nums[i+4],display:i=>nums.slice(i,i+4).join("   "),options:i=>numericOptions(nums[i+4])},
  shapes:{values:shapeSets[r],index:0,answer:i=>shapeSets[r][i+4],display:i=>shapeSets[r].slice(i,i+4).join("   "),options:i=>shapeOptions(shapeSets[r][i+4])},
  maths:{values:maths,index:0,answer:i=>maths[i+4],display:i=>maths.slice(i,i+4).join("   "),options:i=>numericOptions(maths[i+4])}
 };
}
function numericOptions(answer){
 const vals=[answer,answer+2,answer-2,answer+4];
 return shuffle(vals.map(v=>String(v)));
}
function shapeOptions(answer){
 const all=["○","▲","□","●","△","■","◇","◆"];
 return shuffle([answer,...shuffle(all.filter(x=>x!==answer)).slice(0,3)]);
}
function begin(r){
 round=r;task=0;correct=0;attempts=0;locked=false;streams=buildStreams(r);
 order=r===0?["numbers","shapes","maths","numbers","shapes","maths","numbers","shapes","maths","numbers","shapes","maths"]:["numbers","numbers","numbers","numbers","shapes","shapes","shapes","shapes","maths","maths","maths","maths"];
 started=Date.now();clearInterval(timer);timer=setInterval(()=>$("clock").textContent=fmt(Math.floor((Date.now()-started)/1000)),250);
 ["intro","round-result","final-result"].forEach(id=>$(id).classList.add("hidden"));$("game").classList.remove("hidden");render();
}
function render(){
 if(task>=12){finish();return}
 locked=false;
 const key=order[task],s=streams[key],i=s.index;
 $("counter").textContent=`Task ${task+1} of 12`;$("progress").style.width=(task/12*100)+"%";
 $("activity-label").textContent=names[key];$("round-label").textContent=`Round ${round+1} · ${round===0?"Switching":"Batching"}`;
 $("task-title").textContent=key==="shapes"?"Continue the shape pattern":"Continue the sequence";
 $("task-instruction").textContent="Which item comes next?";
 $("pattern").textContent=s.display(i);
 $("choices").innerHTML="";$("feedback").textContent="";$("feedback").className="game-feedback";
 s.options(i).forEach((value,index)=>{const b=document.createElement("button");b.className="choice";b.type="button";b.textContent=value;b.addEventListener("click",()=>choose(value,b));$("choices").appendChild(b)});
}
function choose(value,button){
 if(locked)return;locked=true;attempts++;
 const key=order[task],s=streams[key],expected=String(s.answer(s.index)),isCorrect=String(value)===expected;
 if(isCorrect)correct++;
 [...$("choices").children].forEach(b=>{b.disabled=true;if(b.textContent===expected)b.classList.add("correct")});
 if(!isCorrect)button.classList.add("wrong");
 $("feedback").textContent=isCorrect?"Correct — nice work":`Not quite — the answer was ${expected}`;
 $("feedback").className="game-feedback "+(isCorrect?"good":"bad");
 s.index++;
 setTimeout(()=>{task++;render()},700);
}
function finish(){
 clearInterval(timer);const seconds=Math.floor((Date.now()-started)/1000),accuracy=Math.round(correct/attempts*100);
 results[round]={seconds,correct,attempts,accuracy};
 $("game").classList.add("hidden");$("round-result").classList.remove("hidden");
 $("round-heading").textContent=(round===0?"Switching":"Batching")+" round complete";
 $("round-message").textContent="Take a moment to think about how that round felt, as well as your time and accuracy";
 $("round-time").textContent=fmt(seconds);$("round-accuracy").textContent=accuracy+"%";$("round-correct").textContent=correct+" / 12";
 if(round===1){$("round-result").classList.add("hidden");showFinal()}
}
function showFinal(){
 $("final-result").classList.remove("hidden");
 $("switch-time").textContent=fmt(results[0].seconds);$("switch-accuracy").textContent=`${results[0].correct} / 12 correct · ${results[0].accuracy}% accuracy`;
 $("batch-time").textContent=fmt(results[1].seconds);$("batch-accuracy").textContent=`${results[1].correct} / 12 correct · ${results[1].accuracy}% accuracy`;
}
$("start").addEventListener("click",()=>begin(0));$("next-round").addEventListener("click",()=>begin(1));
$("play-again").addEventListener("click",()=>{results={};begin(0)});
