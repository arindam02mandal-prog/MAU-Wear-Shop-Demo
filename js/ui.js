import { Config } from "./config.js";

export const UI = {
  el(id){ return document.getElementById(id) },
  qs(sel, root=document){ return root.querySelector(sel) },
  qsa(sel, root=document){ return [...root.querySelectorAll(sel)] },
  fmt(n){ return Config.currency + n.toLocaleString() },

  toast(msg, type=""){ 
    const c = UI.el("toast-container");
    const d = document.createElement("div");
    d.className = `toast ${type}`;
    d.textContent = msg;
    c.appendChild(d);
    setTimeout(()=>{ d.remove(); }, 3200);
  },

  confirm(msg){
    return new Promise(res=>{
      const ok = confirm(msg);
      res(ok);
    });
  },

  setBranding(){
    UI.el("brand-logo").textContent = Config.brand;
    UI.el("brand-tagline").textContent = Config.tagline;
    UI.el("founders").textContent = Config.founders.join(" & ");
  },

  animateIn(el){ el?.classList?.add("fade-in"); setTimeout(()=>el?.classList?.remove("fade-in"), 400); }
};