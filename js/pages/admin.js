import { UI } from "../ui.js";
import { State } from "../state.js";
import { Charts } from "../charts.js";
import { Config } from "../config.js";

export const AdminPages = {
  layout(active="dashboard"){
    const app = document.getElementById("app");
    const s = State.getSettings();
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2>ERP Simulator</h2>
        <div style="display:flex;gap:12px;align-items:center">
          <label>Role</label>
          <select id="role">
            ${Config.roles.map(r=>`<option ${s.role===r?"selected":""}>${r}</option>`).join("")}
          </select>
          <label>Warehouse</label>
          <select id="warehouse">
            ${State.getWarehouses().map(w=>`<option value="${w.id}">${w.name}</option>`).join("")}
          </select>
        </div>
      </div>
      <nav class="subnav">
        ${["dashboard","orders","inventory","suppliers","po","hr","crm","analytics","compliance","settings"].map(tab=>`
          <a href="#/admin/${tab}" class="${active===tab?"active":""}">${tab[0].toUpperCase()+tab.slice(1)}</a>
        `).join("")}
      </nav>
      <div id="admin-view"></div>
    `;
    document.getElementById("role").onchange = (e)=>{ State.setSettings({role:e.target.value}); UI.toast(`Role: ${e.target.value}`); };
    document.getElementById("warehouse").onchange = ()=>{};
  },

  dashboard(){
    AdminPages.layout("dashboard");
    const v = document.getElementById("admin-view");
    const k = State.kpis();
    v.innerHTML = `
      <div class="kpis">
        <div class="kpi"><div class="label">Revenue</div><div class="value">${formatCurrency(k.revenue)}</div></div>
        <div class="kpi"><div class="label">Expenses</div><div class="value">${formatCurrency(k.expenses)}</div></div>
        <div class="kpi"><div class="label">Profit</div><div class="value">${formatCurrency(k.profit)}</div></div>
        <div class="kpi"><div class="label">Orders Today</div><div class="value">${k.ordersToday}</div></div>
        <div class="kpi"><div class="label">Stock Alerts</div><div class="value">${k.stockAlerts}</div></div>
      </div>

      <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;margin-top:12px">
        <div class="card p">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>Sales (Last 30 days)</strong>
            <div>
              <button class="btn ghost" id="sim-5">Simulate 5 orders</button>
              <button class="btn ghost" id="sim-20">Simulate 20 orders</button>
            </div>
          </div>
          <canvas id="chart-sales" height="120"></canvas>
        </div>
        <div class="card p">
          <strong>Demand Forecast</strong>
          <p class="muted">Based on trailing 14-day moving average + 10% uplift.</p>
          <div id="forecast-text" style="white-space:pre-wrap"></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:12px">
        <div class="card p"><strong>Best-selling SKUs</strong><canvas id="chart-best" height="120"></canvas></div>
        <div class="card p"><strong>Returns %</strong><canvas id="chart-returns" height="120"></canvas></div>
        <div class="card p">
          <strong>Ad ROI</strong>
          <div style="display:flex;gap:6px;align-items:center;margin-top:8px">
            <input id="ad-spend" type="number" min="0" placeholder="Enter spend (₹)" style="width:120px">
            <button id="calc-roi" class="btn">Estimate</button>
          </div>
          <div id="roi-out" class="muted" style="margin-top:8px"></div>
        </div>
      </div>
    `;
    Charts.renderAll(30);
    v.querySelector("#sim-5").onclick = ()=>{ State.simulateOrders(5,7); AdminPages.dashboard(); UI.toast("Simulated 5 orders", "success"); };
    v.querySelector("#sim-20").onclick = ()=>{ State.simulateOrders(20,30); AdminPages.dashboard(); UI.toast("Simulated 20 orders", "success"); };
    renderForecast();
    v.querySelector("#calc-roi").onclick = ()=>{
      const spend = +v.querySelector("#ad-spend").value || 0;
      const cpc = 12; // ₹ per click
      const conv = 0.025; // 2.5%
      const aov = 2200; // avg order value
      const clicks = Math.floor(spend/cpc);
      const orders = Math.round(clicks*conv);
      const sales = orders*aov;
      const roas = spend ? (sales/spend).toFixed(2) : "0";
      v.querySelector("#roi-out").innerHTML = `Traffic: ${clicks} clicks • Est. orders: ${orders}<br/>Sales: ${formatCurrency(sales)} • ROAS: ${roas}x`;
    };
  },

  orders(){
    AdminPages.layout("orders");
    const v = document.getElementById("admin-view");
    const orders = State.getOrders().sort((a,b)=>b.date.localeCompare(a.date));
    v.innerHTML = `
      <div class="card p">
        <table class="table">
          <tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th>Items</th></tr>
          ${orders.map(o=>`
            <tr>
              <td>${o.id}</td>
              <td>${new Date(o.date).toLocaleString()}</td>
              <td>${o.status}</td>
              <td>${formatCurrency(o.total)}</td>
              <td>${o.items.map(i=>`${i.sku} x${i.qty}`).join(", ")}</td>
            </tr>
          `).join("")}
        </table>
      </div>
    `;
  },

  inventory(){
    AdminPages.layout("inventory");
    const v = document.getElementById("admin-view");
    const prods = State.getProducts();
    v.innerHTML = `
      <div class="card p">
        <table class="table">
          <tr><th>SKU</th><th>Product</th><th>Stock (All WH)</th><th>Low?</th><th>Actions</th></tr>
          ${prods.map(p=>{
            const total = Object.values(p.stockByWarehouse||{}).reduce((a,b)=>a+(b||0),0);
            const low = total <= Config.lowStockThreshold;
            return `
              <tr>
                <td>${p.sku}</td>
                <td>${p.name}</td>
                <td>${total}</td>
                <td>${low?'<span class="badge-soft">Low</span>':''}</td>
                <td>
                  <button class="btn ghost" data-adj="${p.id}">+10</button>
                  <button class="btn ghost" data-adjneg="${p.id}">-1</button>
                  <button class="btn" data-reorder="${p.sku}">Auto-Reorder</button>
                </td>
              </tr>
            `;
          }).join("")}
        </table>
      </div>
    `;
    v.querySelectorAll("[data-adj]").forEach(b=>b.onclick=()=>{
      guard(()=>{ State.adjustStock(+b.dataset.adj, Config.warehouses[0].id, +10); AdminPages.inventory(); UI.toast("Stock increased", "success"); });
    });
    v.querySelectorAll("[data-adjneg]").forEach(b=>b.onclick=()=>{
      guard(()=>{ State.adjustStock(+b.dataset.adjneg, Config.warehouses[0].id, -1); AdminPages.inventory(); UI.toast("Stock decreased", "warn"); });
    });
    v.querySelectorAll("[data-reorder]").forEach(b=>b.onclick=()=>{
      guard(()=>{
        const sku = b.dataset.reorder;
        const sup = State.getSuppliers().find(s=>s.sku===sku) || {id:"SUP1", price:350, name:"Default Supplier"};
        const po = State.createPO({supplierId:sup.id, sku, qty: sup.moq || 50, unitCost: sup.price || 300});
        UI.toast(`PO ${po.id} created`, "success");
      });
    });
  },

  suppliers(){
    AdminPages.layout("suppliers");
    const v = document.getElementById("admin-view");
    const sups = State.getSuppliers();
    v.innerHTML = `
      <div class="card p">
        <table class="table">
          <tr><th>ID</th><th>Name</th><th>SKU</th><th>MOQ</th><th>Unit Price</th><th>Lead (days)</th><th>Contact</th></tr>
          ${sups.map(s=>`
            <tr>
              <td>${s.id}</td><td>${s.name}</td><td>${s.sku}</td>
              <td>${s.moq}</td><td>${formatCurrency(s.price)}</td><td>${s.leadTimeDays}</td><td>${s.contact}</td>
            </tr>
          `).join("")}
        </table>
      </div>
    `;
  },

  po(){
    AdminPages.layout("po");
    const v = document.getElementById("admin-view");
    const pos = State.getPOs().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    v.innerHTML = `
      <div class="card p">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
          <input id="po-sku" placeholder="SKU" style="width:120px">
          <input id="po-qty" type="number" placeholder="Qty" style="width:80px">
          <input id="po-cost" type="number" placeholder="Unit Cost" style="width:100px">
          <button id="po-create" class="btn">Create PO</button>
        </div>
        <table class="table">
          <tr><th>PO</th><th>SKU</th><th>Qty</th><th>Unit Cost</th><th>Status</th><th>Expected</th><th>Actions</th></tr>
          ${pos.map(p=>`
            <tr>
              <td>${p.id}</td><td>${p.sku}</td><td>${p.qty}</td><td>${formatCurrency(p.unitCost)}</td>
              <td>${p.status}</td><td>${new Date(p.expectedDate).toLocaleDateString()}</td>
              <td><button class="btn" data-adv="${p.id}">Advance</button></td>
            </tr>
          `).join("")}
        </table>
      </div>
    `;
    v.querySelector("#po-create").onclick = ()=>{
      guard(()=>{
        const sku = v.querySelector("#po-sku").value;
        const qty = +v.querySelector("#po-qty").value || 50;
        const cost = +v.querySelector("#po-cost").value || 300;
        const sup = State.getSuppliers().find(s=>s.sku===sku);
        const po = State.createPO({supplierId: sup?.id || "SUP1", sku, qty, unitCost: cost});
        UI.toast(`PO ${po.id} created`, "success");
        AdminPages.po();
      });
    };
    v.querySelectorAll("[data-adv]").forEach(b=>b.onclick=()=>{ guard(()=>{ State.advancePO(b.dataset.adv); AdminPages.po(); }) });
  },

  hr(){
    AdminPages.layout("hr");
    const v = document.getElementById("admin-view");
    const emps = State.getEmployees();
    v.innerHTML = `
      <div class="card p">
        <table class="table">
          <tr><th>ID</th><th>Name</th><th>Role</th><th>Email</th></tr>
          ${emps.map(e=>`<tr><td>${e.id}</td><td>${e.name}</td><td>${e.role}</td><td>${e.email}</td></tr>`).join("")}
        </table>
      </div>
    `;
  },

  crm(){
    AdminPages.layout("crm");
    const v = document.getElementById("admin-view");
    const customers = State.getCustomers();
    const orders = State.getOrders();
    v.innerHTML = `
      <div class="grid">
        <div class="card p">
          <strong>Customers</strong>
          <ul id="cust-list">
            ${customers.map(c=>`<li><a href="#/admin/crm?c=${c.id}" data-c="${c.id}">${c.name} • ${c.email}</a></li>`).join("")}
          </ul>
        </div>
        <div class="card p" id="cust-detail">
          <em class="muted">Select a customer to view profile</em>
        </div>
      </div>
    `;
    const params = new URLSearchParams(location.hash.split("?")[1]||"");
    const cid = params.get("c");
    if (cid){
      const c = State.getCustomer(cid);
      const cOrders = orders.filter(o=>o.customerId===cid);
      const el = v.querySelector("#cust-detail");
      el.innerHTML = `
        <h3>${c.name}</h3>
        <div class="muted">${c.email} • ${c.phone||""}</div>
        <h4 style="margin-top:10px">Orders</h4>
        <ul>${cOrders.map(o=>`<li>${o.id} — ${o.status} — ${formatCurrency(o.total)}</li>`).join("") || "<li>None</li>"}</ul>
        <h4>Notes</h4>
        <textarea id="note" rows="3" style="width:100%" placeholder="Add a note"></textarea>
        <button id="send-msg" class="btn" style="margin-top:8px">Send Message</button>
        <div id="msgs" style="margin-top:10px"></div>
      `;
      const msgs = JSON.parse(localStorage.getItem("mau:messages")||"[]").filter(m=>m.customerId===cid);
      const msgsEl = el.querySelector("#msgs");
      msgsEl.innerHTML = msgs.map(m=>`<div class="muted">[${new Date(m.date).toLocaleString()}] You: ${m.message} • Bot: ${m.response}</div>`).join("") || "<em class='muted'>No messages yet</em>";
      el.querySelector("#send-msg").onclick = ()=>{
        const msg = el.querySelector("#note").value.trim();
        if (!msg) return;
        const response = botReply(msg);
        State.addMessage({customerId: cid, message: msg, response});
        AdminPages.crm();
        UI.toast("Message logged", "success");
      };
    }
  },

  analytics(){
    AdminPages.layout("analytics");
    const v = document.getElementById("admin-view");
    v.innerHTML = `
      <div class="card p">
        <div style="display:flex;gap:8px;align-items:center;justify-content:space-between">
          <strong>Analytics</strong>
          <div>
            <label>Range</label>
            <select id="range">
              <option value="7">7d</option><option value="14">14d</option><option value="30" selected>30d</option><option value="90">90d</option>
            </select>
            <input id="sim-n" type="number" min="1" value="10" style="width:80px">
            <button id="sim-go" class="btn">Simulate N orders</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;margin-top:8px">
          <div class="card p"><canvas id="chart-sales" height="120"></canvas></div>
          <div class="card p"><canvas id="chart-returns" height="120"></canvas></div>
        </div>
        <div class="card p" style="margin-top:12px"><canvas id="chart-best" height="140"></canvas></div>
      </div>
    `;
    Charts.renderAll(30);
    v.querySelector("#range").onchange = (e)=>Charts.renderAll(+e.target.value);
    v.querySelector("#sim-go").onclick = ()=>{
      const n = +v.querySelector("#sim-n").value || 10;
      State.simulateOrders(n, 30);
      Charts.renderAll(+v.querySelector("#range").value);
      UI.toast(`Simulated ${n} orders`, "success");
    };
  },

  compliance(){
    AdminPages.layout("compliance");
    const v = document.getElementById("admin-view");
    v.innerHTML = `
      <div class="card p">
        <strong>GST Filing — Invoice Summary</strong>
        <div style="display:flex;gap:8px;margin-top:8px">
          <input id="gst-month" type="month" />
          <button id="gst-gen" class="btn">Generate PDF</button>
        </div>
        <div class="muted" style="margin-top:8px">Role hint: ${State.getSettings().role} (UI only)</div>
      </div>
      <div class="card p" style="margin-top:12px">
        <strong>Export Monthly Revenue PDF</strong>
        <button id="rev-pdf" class="btn" style="margin-top:8px">Export</button>
      </div>
    `;
    v.querySelector("#gst-gen").onclick = ()=>{
      const month = v.querySelector("#gst-month").value || new Date().toISOString().slice(0,7);
      generateGST(month);
    };
    v.querySelector("#rev-pdf").onclick = ()=>exportRevenuePDF();
  },

  settings(){
    AdminPages.layout("settings");
    const v = document.getElementById("admin-view");
    const s = State.getSettings();
    v.innerHTML = `
      <div class="card p">
        <div style="display:flex;gap:12px;align-items:center">
          <label><input type="checkbox" id="show-cogs" ${s.pricing.showCOGS?"checked":""}/> Show COGS</label>
          <label>Tax Rate <input id="tax" type="number" step="0.01" value="${s.pricing.taxRate}"/></label>
          <button id="save" class="btn">Save</button>
          <button id="pitch" class="btn secondary">${s.pitchDeckMode ? "Disable" : "Enable"} Pitch Deck Mode</button>
          <button id="reset" class="btn warn">Reset Demo Data</button>
        </div>
      </div>
    `;
    v.querySelector("#save").onclick = ()=>{
      State.setSettings({pricing:{...s.pricing, showCOGS: v.querySelector("#show-cogs").checked, taxRate:+v.querySelector("#tax").value}});
      UI.toast("Settings saved", "success");
    };
    v.querySelector("#pitch").onclick = ()=>{
      const newVal = !State.getSettings().pitchDeckMode;
      State.setSettings({pitchDeckMode: newVal});
      document.body.classList.toggle("pitchdeck", newVal);
      v.querySelector("#pitch").textContent = newVal ? "Disable Pitch Deck Mode" : "Enable Pitch Deck Mode";
    };
    v.querySelector("#reset").onclick = async ()=>{
      if (await UI.confirm("Reset LocalStorage demo data?")){
        State.resetAll();
        location.reload();
      }
    };
  }
};

function formatCurrency(n){ return "₹" + (n||0).toFixed(2) }

function guard(fn){
  const role = State.getSettings().role;
  if (role!=="Admin"){
    UI.toast("Viewer mode: action disabled", "danger");
    return;
  }
  fn();
}

function botReply(text){
  const t = text.toLowerCase();
  if (t.includes("return")) return "We offer 30-day hassle-free returns. Keep tags on, use original packaging.";
  if (t.includes("status") || t.includes("where") || t.includes("order")) return "Orders move Placed → Packed → Shipped → Delivered. DM us your Order ID!";
  if (t.includes("size")) return "Most customers order true-to-size. See the size chart on product pages.";
  return "Thanks for reaching out! Our team will get back within 24 hours.";
}

function renderForecast(){
  const orders = State.getOrders().filter(o=>o.status!=="Returned").sort((a,b)=>a.date.localeCompare(b.date));
  // daily sum last 14 days
  const last14 = orders.filter(o=>new Date(o.date)>=new Date(Date.now()-14*864e5));
  const ma = last14.length ? last14.reduce((s,o)=>s+o.items.reduce((x,i)=>x+i.qty,0),0)/14 : 2;
  const forecast = Math.round(ma*1.1*30); // monthly forecast
  document.getElementById("forecast-text").textContent =
`Projected demand next 30 days: ~${forecast} units
Recommendation: Maintain safety stock of ${Math.ceil(forecast*0.15)} units per SKU.`;
}

async function generateGST(month){
  const orders = State.getOrders().filter(o=>o.date.slice(0,7)===month);
  const taxable = orders.reduce((s,o)=>s+o.subtotal,0);
  const tax = orders.reduce((s,o)=>s+o.tax,0);
  const total = orders.reduce((s,o)=>s+o.total,0);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(`GST Filing Summary — ${month}`, 14, 16);
  doc.setFontSize(12);
  doc.text(`Total Invoices: ${orders.length}`, 14, 28);
  doc.text(`Taxable Value: ₹${taxable.toFixed(2)}`, 14, 36);
  doc.text(`Tax (GST): ₹${tax.toFixed(2)}`, 14, 44);
  doc.text(`Gross: ₹${total.toFixed(2)}`, 14, 52);
  doc.text(`Generated by MAU ERP Simulator`, 14, 68);
  doc.save(`GST_${month}.pdf`);
}

function exportRevenuePDF(){
  const orders = State.getOrders();
  const byMonth = {};
  orders.forEach(o=>{
    const m = o.date.slice(0,7);
    byMonth[m] = (byMonth[m]||0) + o.total;
  });
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(`Monthly Revenue`, 14, 16);
  doc.setFontSize(12);
  let y=28;
  Object.entries(byMonth).sort().forEach(([m,v])=>{
    doc.text(`${m}: ₹${v.toFixed(2)}`, 14, y); y+=8;
  });
  doc.save("Monthly_Revenue.pdf");
}