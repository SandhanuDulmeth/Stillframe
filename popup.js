"use strict";
const {defaults,dayKey,lastWeek} = Stillframe;
const $ = id => document.getElementById(id);
let state = {...defaults,history:{}};
function notice(message="") { $("notice").textContent = message; }
async function save(change) {
  try {await chrome.storage.local.set(change); notice();}
  catch {notice("Could not save this setting. Please try again."); draw();}
}
function rows(id,items) {
  for (const [key,title,description] of items) {
    const label = document.createElement("label"), body = document.createElement("span"),
      small = document.createElement("small"), input = document.createElement("input");
    label.className="row"; body.textContent=title; small.textContent=description;
    body.append(small); input.type="checkbox";input.className="switch";input.dataset.key=key;
    input.onchange=async () => {
      if (key !== "ads") return save({[key]:input.checked});
      try {
        const result = await chrome.runtime.sendMessage({type:"ads",enabled:input.checked});
        if (!result?.ok) throw Error();
      } catch {draw();notice("Could not change ad filtering.");}
    };
    label.append(body,input);$(id).append(label);
  }
}
rows("quickRows",[["shorts","Hide Shorts","Shelves, search results and direct links"],["ads","Filter ads","Known ad requests and sponsored placements"]]);
rows("filterRows",[["comments","Hide comments","Comment threads below videos"],["related","Hide recommendations","Suggested videos beside the player"],["home","Hide home feed","Keep search and subscriptions available"],["endCards","Hide end screens","Suggested videos over the player"]]);
rows("studioRows",[["compact","Compact cards","Smaller cards in supported desktop feeds"],["playerTools","Player tools","PiP and up to 300% volume below the video"]]);
rows("trackingRows",[["tracking","Track watch time","Visible playback or picture-in-picture, stored locally"]]);
function tab(id) {
  document.querySelectorAll("main section").forEach(s=>s.hidden=s.id!==id);
  document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===id)));
  notice();confirmClear=false;$("clear").textContent="Clear viewing totals";
}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
$("todayLink").onclick=()=>tab("activity");
for (const k of ["theme","accent","marker","focusMinutes"]) $(k).onchange=()=>save({[k]:k==="focusMinutes"?Number($(k).value):$(k).value});
$("sessionBtn").onclick=()=>save({focusUntil:state.focusUntil>Date.now()?0:Date.now()+state.focusMinutes*60000});
function timer() {
  const left=Math.max(0,Math.ceil((state.focusUntil-Date.now())/1000));
  $("sessionLabel").textContent=left?"Focus break in progress":"Focus break";
  if (left) $("clock").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
  else {
    const unit=document.createElement("span");unit.textContent=" min";$("clock").replaceChildren(String(state.focusMinutes),unit);
  }
  $("sessionDesc").textContent=left?"YouTube will reopen when the timer ends.":"Pause YouTube across your tabs.";
  $("focusMinutes").hidden=Boolean(left);$("sessionBtn").textContent=left?"End break early":"Start break";
}
$("channelForm").onsubmit=e=>{
  e.preventDefault();
  const name=$("channel").value.trim();
  if (!name) return;
  if (state.channels.some(n=>n.toLowerCase()===name.toLowerCase())) {notice("That channel is already hidden.");return;}
  save({channels:[...state.channels,name]});$("channel").value="";
};
let confirmClear=false;
$("clear").onclick=async()=>{
  if (!confirmClear) {confirmClear=true;$("clear").textContent="Confirm clear";notice("Clear the last seven days of watch time?");return;}
  confirmClear=false;$("clear").textContent="Clear viewing totals";
  try {const r=await chrome.runtime.sendMessage({type:"clearHistory"});notice(r?.ok?"Viewing totals cleared.":"Could not clear totals.");}
  catch {notice("Could not clear totals.");}
};
function duration(ms) {
  const min=Math.floor((ms||0)/60000);
  if (ms>0 && min===0) return "<1 min";
  if (min>=60) return Math.floor(min/60)+"h "+min%60+"m";
  return min+" min";
}
function drawHistory() {
  const week=lastWeek(), values=week.map(day=>state.history[day]||0), max=Math.max(1,...values);
  $("today").textContent=duration(state.history[dayKey()]);
  $("total").textContent=duration(values.reduce((a,b)=>a+b,0));
  $("chart").replaceChildren(...week.map((day,i)=>{
    const el=document.createElement("div"),bar=document.createElement("i"),label=document.createElement("b"),value=document.createElement("span");
    el.className="day";bar.style.height=(2+Math.round(47*values[i]/max))+"px";
    label.textContent=new Date(day+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"});
    value.textContent=duration(values[i]).replace(" min","m");el.title=day+" · "+duration(values[i]);
    el.append(value,bar,label);return el;
  }));
}
function draw() {
  document.querySelectorAll("[data-key]").forEach(i=>i.checked=state[i.dataset.key]);
  for (const k of ["theme","accent","marker","focusMinutes"]) $(k).value=state[k];
  $("channelList").replaceChildren(...state.channels.map(name=>{
    const li=document.createElement("li"), btn=document.createElement("button");
    btn.textContent="Remove";btn.setAttribute("aria-label","Show "+name+" again");
    btn.onclick=()=>save({channels:state.channels.filter(n=>n!==name)});li.append(name,btn);return li;
  }));
  timer();drawHistory();
}
chrome.storage.onChanged.addListener((changes,area)=>{
  if (area!=="local") return;
  for (const [k,v] of Object.entries(changes)) if(k in state) state[k]=v.newValue??defaults[k];
  if(Object.keys(changes).every(k=>k==="history"||k==="recent")) drawHistory();else draw();
});
chrome.storage.local.get(state).then(data=>{state=data;draw();setInterval(timer,1000);});
