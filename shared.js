"use strict";
globalThis.Stillframe = (() => {
  const defaults = {
    shorts: true, ads: true, comments: false, related: false, home: false,
    endCards: false, tracking: true, playerTools: true, compact: false,
    theme: "native", accent: "native", marker: "native", channels: [],
    focusUntil: 0, focusMinutes: 25
  };
  function dayKey(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"),
      String(date.getDate()).padStart(2,"0")].join("-");
  }
  function lastWeek() {
    return Array.from({length:7}, (_,i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      return dayKey(d);
    });
  }
  return {defaults, dayKey, lastWeek};
})();
