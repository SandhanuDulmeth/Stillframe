"use strict";
(() => {
  const {defaults} = Stillframe;
  let settings = {...defaults};
  let active = false, pendingRender = false, rescanAll = true, blockNames = new Set();
  let watchedVideo, segmentStart = 0, waiting = true, focusPanel, controls;
  const dirty = new Set(), audio = new WeakMap();
  const cards = "ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytd-playlist-video-renderer,yt-lockup-view-model,ytm-video-with-context-renderer,ytm-compact-video-renderer";
  const owner = "ytd-channel-name a,#channel-name a,.yt-content-metadata-view-model__metadata-row a,.yt-lockup-metadata-view-model__metadata a,.ytm-badge-and-byline-item-byline a,a.yt-core-attributed-string__link[href^='/@']";
  const norm = value => value.trim().toLowerCase();
  const locked = () => settings.focusUntil > Date.now();
  const video = () => document.querySelector("#movie_player video.html5-main-video,#movie_player video,video.html5-main-video,ytm-player video");
  function updateFilters() {
    const root = document.documentElement;
    if (!root) return;
    for (const key of ["shorts","ads","comments","related","endCards","compact"])
      root.toggleAttribute("sf-"+key.toLowerCase(),settings[key]);
    root.toggleAttribute("sf-home",settings.home && location.pathname === "/");
    for (const key of ["theme","accent","marker"]) {
      if (settings[key] === "native") root.removeAttribute("sf-"+key);
      else root.setAttribute("sf-"+key,settings[key]);
    }
  }
  function filterCard(card) {
    const match = Array.from(card.querySelectorAll(owner)).some(link => {
      const path = link.pathname || "";
      if (!/^\/(?:@|channel\/|user\/|c\/)/.test(path)) return false;
      return blockNames.has(norm(link.textContent)) || blockNames.has(norm(path.split("/")[1]));
    });
    card.toggleAttribute("data-stillframe-channel-hidden",match);
  }
  function filterChannels() {
    if (rescanAll) {
      if (blockNames.size) document.querySelectorAll(cards).forEach(filterCard);
      else document.querySelectorAll("[data-stillframe-channel-hidden]").forEach(c => c.removeAttribute("data-stillframe-channel-hidden"));
    } else if (blockNames.size) {
      const affected = new Set();
      for (const node of dirty) {
        if (!node.isConnected) continue;
        const parent = node.closest(cards);
        if (parent) affected.add(parent);
        node.querySelectorAll(cards).forEach(card => affected.add(card));
      }
      affected.forEach(filterCard);
    }
    dirty.clear();
    rescanAll = false;
  }
  function flush() {
    const end = Date.now();
    if (segmentStart && end > segmentStart && chrome.runtime?.id) {
      chrome.runtime.sendMessage({type:"playback",start:segmentStart,end}).catch(()=>{});
    }
    segmentStart = 0;
  }
  function sample() {
    flush();
    if (watchedVideo && watchedVideo.isConnected && !waiting && !watchedVideo.paused &&
        !watchedVideo.ended && !watchedVideo.seeking && watchedVideo.readyState >= 2 &&
        (!document.hidden || document.pictureInPictureElement === watchedVideo) &&
        settings.tracking && !locked() && !watchedVideo.closest(".ad-showing,.ad-interrupting") &&
        (/^\/(watch|shorts|live)(\/|$)/.test(location.pathname))) segmentStart = Date.now();
  }
  function updateFocus() {
    if (!document.body) return;
    const on = locked();
    document.documentElement.toggleAttribute("sf-locked",on);
    if (!on) {focusPanel?.remove(); focusPanel = null; return;}
    if (watchedVideo && !watchedVideo.paused) watchedVideo.pause();
    if (!focusPanel) {
      if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
      if (document.pictureInPictureElement) document.exitPictureInPicture().catch(()=>{});
      focusPanel = document.createElement("stillframe-break");
      const shadow = focusPanel.attachShadow({mode:"open"});
      shadow.innerHTML = '<style>:host{position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;background:#102c29;color:#f6f5db;text-align:center;font:16px system-ui}h1{font:normal clamp(38px,7vw,76px) Georgia;margin:16px 0}p{color:#b9cebb;margin:5px}strong{display:block;color:#d1ee9a;font:600 44px system-ui;font-variant-numeric:tabular-nums;margin:18px}button{justify-self:center;padding:10px 22px;border:1px solid #819e87;color:inherit;background:transparent;border-radius:30px;cursor:pointer}</style><p>Stillframe</p><h1>Focus break</h1><p>YouTube will be available again in</p><strong></strong><button>End break early</button>';
      shadow.querySelector("button").onclick = () => chrome.storage.local.set({focusUntil:0});
      document.body.append(focusPanel);
      shadow.querySelector("button").focus();
    }
    const sec = Math.ceil((settings.focusUntil-Date.now())/1000);
    const clock = Math.floor(sec/60)+"m "+String(sec%60).padStart(2,"0")+"s";
    const out = focusPanel.shadowRoot.querySelector("strong");
    if (out.textContent !== clock) out.textContent = clock;
  }
  function buildControls() {
    const box = document.createElement("div");
    box.id = "sf-player-tools";
    box.innerHTML = '<button type="button">Picture-in-picture</button><label>Volume <select aria-label="Volume multiplier"><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option><option value="3">300%</option></select></label><span role="status"></span>';
    const pip = box.querySelector("button"), select = box.querySelector("select"), status = box.querySelector("span");
    pip.onclick = async () => {
      try {
        const v = video();
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await v.requestPictureInPicture();
        status.textContent = "";
      } catch { status.textContent = "Picture-in-picture is unavailable for this video."; }
    };
    select.onchange = async () => {
      const v = video();
      if (!v) return;
      try {
        let nodes = audio.get(v);
        if (!nodes) {
          if (v.currentSrc && new URL(v.currentSrc).origin !== location.origin && !v.crossOrigin)
            throw Error("Audio source cannot be amplified");
          const ctx = new AudioContext();
          try {
            await ctx.resume();
            const source = ctx.createMediaElementSource(v), gain = ctx.createGain();
            source.connect(gain).connect(ctx.destination);
            nodes = {ctx,gain};
            audio.set(v,nodes);
          } catch (e) {await ctx.close(); throw e;}
        }
        await nodes.ctx.resume();
        nodes.gain.gain.value = Number(select.value);
        status.textContent = "";
      } catch {select.value = String(audio.get(v)?.gain.gain.value || 1); status.textContent = "Boost is unavailable for this audio source.";}
    };
    return box;
  }
  function render() {
    pendingRender = false;
    if (!active) return;
    updateFilters();
    if (settings.shorts && /^(?:\/shorts(?:\/|$)|\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/shorts\/?$)/.test(location.pathname)) {
      video()?.pause();
      location.replace("/feed/subscriptions");
      return;
    }
    filterChannels();
    const v = video();
    if (v !== watchedVideo) {
      flush(); watchedVideo = v; waiting = !v || v.paused || v.readyState < 3;
      sample();
    }
    updateFocus();
    const mount = settings.playerTools && v && location.pathname === "/watch" &&
      document.querySelector("ytd-watch-flexy #above-the-fold, ytd-watch-flexy #info-contents,ytm-watch .slim-video-metadata-header");
    if (mount) {
      controls ||= buildControls();
      if (controls.parentNode !== mount) mount.prepend(controls);
      controls.querySelector("select").value = String(audio.get(v)?.gain.gain.value || 1);
    } else {
      controls?.remove();
      const gain = v && audio.get(v)?.gain;
      if (gain) gain.gain.value = 1;
    }
  }
  function schedule() {
    if (pendingRender) return;
    pendingRender = true;
    requestAnimationFrame(render);
  }
  for (const evt of ["playing","waiting","pause","ended","seeking","emptied","enterpictureinpicture","leavepictureinpicture"]) {
    document.addEventListener(evt,e => {
      if (e.target !== watchedVideo) {if (e.target instanceof HTMLVideoElement) schedule(); return;}
      if (evt === "playing") {waiting = false; if (locked()) watchedVideo.pause();}
      else if (!evt.endsWith("pictureinpicture")) waiting = true;
      sample();
    },true);
  }
  document.addEventListener("visibilitychange",sample);
  window.addEventListener("pagehide",flush);
  for (const event of ["yt-navigate-finish","yt-page-data-updated","popstate","pageshow"])
    window.addEventListener(event,() => {rescanAll = true; schedule();});
  const observer = new MutationObserver(records => {
    if (blockNames.size && !rescanAll) {
      for (const record of records) {
        const element = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        if (element?.closest(cards)) dirty.add(element);
        for (const n of record.addedNodes) if (n.nodeType === 1) dirty.add(n);
      }
    }
    schedule();
  });
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area !== "local") return;
    let changed = false;
    for (const k of Object.keys(defaults)) if (k in changes) {
      settings[k] = changes[k].newValue ?? defaults[k]; changed = true;
    }
    if (!changed || !active) return;
    if ("channels" in changes) {blockNames = new Set(settings.channels.map(norm)); rescanAll = true;}
    render(); sample();
  });
  chrome.storage.local.get(defaults).then(saved => {
    settings = saved; blockNames = new Set(settings.channels.map(norm)); active = true;
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["href"],characterData:true});
    render();
    setInterval(() => {
      if (!chrome.runtime?.id) {observer.disconnect(); return;}
      if (locked() || focusPanel) updateFocus();
    },1000);
    setInterval(sample,5000);
  });
})();
