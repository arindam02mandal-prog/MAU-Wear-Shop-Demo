import { Router } from "./router.js";
import { UI } from "./ui.js";
import { State } from "./state.js";
import { PublicPages, updateCartCount } from "./pages/public.js";
import { AdminPages } from "./pages/admin.js";

async function init(){
  await State.seedIfEmpty();
  UI.setBranding();
  updateCartCount();
  setupChatbot();
  setupRoutes();
  setInterval(()=>{ State.autoAdvanceOrderStatuses(); }, 6000); // accelerate for demo
}
init();

function setupRoutes(){
  Router.register("/", ()=>PublicPages.home());
  Router.register("/product", (id)=>PublicPages.product(id));
  Router.register("/cart", ()=>PublicPages.cart());
  Router.register("/checkout", ()=>PublicPages.checkout());
  Router.register("/blog", ()=>PublicPages.blog());

   Router.register("/", ()=>PublicPages.home());
  Router.register("/product", (id)=>PublicPages.product(id));
  Router.register("/cart", ()=>PublicPages.cart());
  Router.register("/checkout", ()=>PublicPages.checkout());
  Router.register("/blog", ()=>PublicPages.blog());

  // This single handler will now manage all '/admin' related routes
  Router.register("/admin", (param) => {
    // The 'param' would be 'dashboard', 'orders', 'inventory', etc.
    if (!param || param === "dashboard") {
      AdminPages.dashboard();
    } else if (param === "orders") {
      AdminPages.orders();
    } else if (param === "inventory") {
      AdminPages.inventory();
    } else if (param === "suppliers") {
      AdminPages.suppliers();
    } else if (param === "po") {
      AdminPages.po();
    } else if (param === "hr") {
      AdminPages.hr();
    } else if (param === "crm") {
      AdminPages.crm();
    } else if (param === "analytics") {
      AdminPages.analytics();
    } else if (param === "compliance") {
      AdminPages.compliance();
    } else if (param === "settings") {
      AdminPages.settings();
    } else {
      // Fallback for any unknown admin sub-paths, default to dashboard
      AdminPages.dashboard();
    }
  });

  Router.setNotFound(()=>document.getElementById("app").innerHTML=`<p>Not found</p>`);
  Router.start();

  Router.setNotFound(()=>document.getElementById("app").innerHTML=`<p>Not found</p>`);
  Router.start();
}

function setupChatbot(){
  const toggle = document.getElementById("chat-toggle");
  const win = document.getElementById("chat-window");
  const input = document.getElementById("chat-input");
  const send = document.getElementById("chat-send");
  const log = document.getElementById("chat-log");

  const push = (who, text)=>{
    const d = document.createElement("div");
    d.className = `msg ${who}`;
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  };

  const reply = (text)=>{
    const t = text.toLowerCase();
    if (t.includes("return")) return "We offer 30-day hassle-free returns. Keep tags on, use original packaging 😊";
    if (t.includes("status") || t.includes("order")) return "Orders move Placed → Packed → Shipped → Delivered. Share your Order ID for details.";
    if (t.includes("shipping")) return "Standard shipping 3–5 business days. Express available at checkout.";
    return "Thanks! A human will follow up shortly.";
  };

  toggle.onclick = ()=> win.classList.toggle("hidden");
  send.onclick = ()=>{
    const val = input.value.trim();
    if (!val) return;
    push("user", val);
    setTimeout(()=>push("bot", reply(val)), 400);
    input.value="";
  };
  input.addEventListener("keydown", e=>{ if (e.key==="Enter") send.click(); });
}
