"use strict";
importScripts("shared.js");
const {defaults, dayKey, lastWeek} = Stillframe;
let queue = Promise.resolve();
function serialized(job) {
  const pending = queue.then(job);
  queue = pending.catch(console.error);
  return pending;
}
async function setAds(enabled) {
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: enabled ? ["ads"] : [], disableRulesetIds: enabled ? [] : ["ads"]
  });
}
function restoreRules() {
  serialized(async () => setAds((await chrome.storage.local.get({ads: defaults.ads})).ads));
}
chrome.runtime.onInstalled.addListener(restoreRules);
chrome.runtime.onStartup.addListener(restoreRules);

// Merge the last few seconds of playback across tabs before adding their duration.
async function record(start, end) {
  const now = Date.now();
  start = Math.ceil(Math.max(Number(start), now - 30000));
  end = Math.floor(Math.min(Number(end), now));
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
  const {tracking, history = {}, recent = []} = await chrome.storage.local.get(["tracking","history","recent"]);
  if (tracking === false) return;
  let cursor = start;
  function add(a,b) {
    while (a < b) {
      const d = new Date(a);
      const key = dayKey(d);
      d.setHours(24,0,0,0);
      const next = Math.min(b, d.getTime());
      history[key] = (history[key] || 0) + next - a;
      a = next;
    }
  }
  for (const [a,b] of recent) {
    if (cursor < a) add(cursor, Math.min(a,end));
    cursor = Math.max(cursor,b);
    if (cursor >= end) break;
  }
  if (cursor < end) add(cursor,end);
  const union = [];
  for (const [a,b] of [...recent,[start,end]].sort((x,y) => x[0]-y[0])) {
    if (b < now-30000) continue;
    const tail = union.at(-1);
    if (tail && tail[1] >= a) tail[1] = Math.max(tail[1],b);
    else union.push([Math.max(a,now-30000),b]);
  }
  const keys = new Set(lastWeek());
  for (const key of Object.keys(history)) if (!keys.has(key)) delete history[key];
  await chrome.storage.local.set({history,recent:union});
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const fromPopup = sender.url === chrome.runtime.getURL("popup.html");
  let job;
  if (msg.type === "playback" && sender.tab && /^https:\/\/(www|m)\.youtube\.com\//.test(sender.url || "")) {
    job = () => record(msg.start,msg.end);
  } else if (fromPopup && msg.type === "ads") {
    job = async () => {
      await setAds(Boolean(msg.enabled));
      await chrome.storage.local.set({ads:Boolean(msg.enabled)});
    };
  } else if (fromPopup && msg.type === "clearHistory") {
    job = () => chrome.storage.local.set({history:{},recent:[]});
  } else return;
  serialized(job).then(() => reply({ok:true}), () => reply({ok:false}));
  return true;
});
