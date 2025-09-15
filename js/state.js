import { Config } from "./config.js";

const LS = {
  get: (k, def=null) => JSON.parse(localStorage.getItem(k) || JSON.stringify(def)),
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v))
};

const KEYS = {
  products: "mau:products",
  customers: "mau:customers",
  suppliers: "mau:suppliers",
  employees: "mau:employees",
  orders: "mau:orders",
  purchaseOrders: "mau:po",
  warehouses: "mau:warehouses",
  blog: "mau:blog",
  settings: "mau:settings",
  cart: "mau:cart",
  messages: "mau:messages"
};

export const State = {
  async seedIfEmpty() {
    // If products exist, assume seeded
    if (LS.get(KEYS.products)) return;

    const [products, customers, employees, blog, suppliersCSV] = await Promise.all([
      fetch("data/products.json").then(r=>r.json()),
      fetch("data/customers.json").then(r=>r.json()),
      fetch("data/employees.json").then(r=>r.json()),
      fetch("data/blog.json").then(r=>r.json()),
      fetch("data/suppliers.csv").then(r=>r.text())
    ]);

    const suppliers = parseCSV(suppliersCSV);

    LS.set(KEYS.products, products);
    LS.set(KEYS.customers, customers);
    LS.set(KEYS.employees, employees);
    LS.set(KEYS.blog, blog);
    LS.set(KEYS.suppliers, suppliers);
    LS.set(KEYS.orders, []);
    LS.set(KEYS.purchaseOrders, []);
    LS.set(KEYS.warehouses, Config.warehouses);
    LS.set(KEYS.settings, {
      role: Config.defaultRole,
      language: "en",
      pricing: { showCOGS: true, taxRate: 0.18 },
      pitchDeckMode: false
    });
    LS.set(KEYS.messages, []);
    LS.set(KEYS.cart, []);
  },

  getSettings(){ return LS.get(KEYS.settings) },
  setSettings(p){ LS.set(KEYS.settings, {...State.getSettings(), ...p}) },

  getProducts(){ return LS.get(KEYS.products, []) },
  setProducts(list){ LS.set(KEYS.products, list) },
  getProduct(id){ return State.getProducts().find(p=>String(p.id)===String(id)) },

  getCustomers(){ return LS.get(KEYS.customers, []) },
  getCustomer(id){ return State.getCustomers().find(c=>String(c.id)===String(id)) },

  getSuppliers(){ return LS.get(KEYS.suppliers, []) },
  getEmployees(){ return LS.get(KEYS.employees, []) },
  getWarehouses(){ return LS.get(KEYS.warehouses, []) },

  getOrders(){ return LS.get(KEYS.orders, []) },
  setOrders(list){ LS.set(KEYS.orders, list) },

  getPOs(){ return LS.get(KEYS.purchaseOrders, []) },
  setPOs(list){ LS.set(KEYS.purchaseOrders, list) },

  getBlog(){ return LS.get(KEYS.blog, []) },

  getCart(){ return LS.get(KEYS.cart, []) },
  setCart(items){ LS.set(KEYS.cart, items); },

  addToCart(item){
    const cart = State.getCart();
    cart.push(item);
    State.setCart(cart);
  },

  placeOrder({customer, items, note}) {
    const id = "ORD" + Math.floor(Math.random()*1e6);
    const date = new Date().toISOString();
    const subtotal = items.reduce((s,i)=>s+i.price*i.qty,0);
    const taxRate = State.getSettings().pricing.taxRate || 0.18;
    const tax = +(subtotal * taxRate).toFixed(2);
    const total = +(subtotal + tax).toFixed(2);
    const order = {
      id, date, items, subtotal, tax, total, status: "Placed",
      timeline: [{status:"Placed", date}],
      customerId: customer?.id || null,
      source: "site"
    };
    const orders = State.getOrders();
    orders.push(order);
    State.setOrders(orders);

    // decrement inventory
    const products = State.getProducts().map(p=>{
      items.filter(i=>i.productId===p.id).forEach(i=>{
        const wh = i.warehouse || Config.warehouses[0].id;
        p.stockByWarehouse[wh] = Math.max(0, (p.stockByWarehouse[wh]||0) - i.qty);
      });
      return p;
    });
    State.setProducts(products);

    State.setCart([]);

    return order;
  },

  adjustStock(productId, warehouseId, delta){
    const products = State.getProducts();
    const p = products.find(p=>p.id===productId);
    if (!p) return;
    p.stockByWarehouse[warehouseId] = Math.max(0, (p.stockByWarehouse[warehouseId]||0)+delta);
    State.setProducts(products);
  },

  lowStockProducts(){
    const th = Config.lowStockThreshold;
    return State.getProducts().filter(p=>{
      const total = Object.values(p.stockByWarehouse||{}).reduce((a,b)=>a+(b||0),0);
      return total <= th;
    });
  },

  createPO({supplierId, sku, qty, unitCost}){
    const id = "PO" + Math.floor(Math.random()*1e6);
    const po = {
      id, supplierId, sku, qty, unitCost,
      status:"Pending", createdAt:new Date().toISOString(),
      expectedDate: new Date(Date.now()+7*864e5).toISOString()
    };
    const pos = State.getPOs();
    pos.push(po);
    State.setPOs(pos);
    return po;
  },

  advancePO(id){
    const pos = State.getPOs();
    const po = pos.find(p=>p.id===id);
    if (!po) return;
    const flow = ["Pending","Confirmed","Received"];
    const idx = flow.indexOf(po.status);
    if (idx < flow.length-1){
      po.status = flow[idx+1];
      // if received -> restock
      if (po.status==="Received"){
        const prod = State.getProducts().find(p=>p.sku===po.sku);
        const wh = Config.warehouses[0].id;
        if (prod){
          prod.stockByWarehouse[wh]=(prod.stockByWarehouse[wh]||0)+po.qty;
          State.setProducts(State.getProducts());
        }
      }
    }
    State.setPOs(pos);
  },

  kpis(){
    const orders = State.getOrders();
    const delivered = orders.filter(o=>o.status==="Delivered");
    const revenue = delivered.reduce((s,o)=>s+o.total,0);
    const cogs = delivered.reduce((s,o)=>s+o.items.reduce((x,i)=>x+(i.cogs||0)*i.qty,0),0);
    // Expenses: mock from POs unit cost
    const expenses = State.getPOs().reduce((s,po)=>s+(po.unitCost*po.qty),0);
    const profit = revenue - cogs - (expenses*0.1); // pretend overhead 10% of PO
    const today = new Date().toISOString().slice(0,10);
    const ordersToday = orders.filter(o=>o.date.slice(0,10)===today).length;
    const stockAlerts = State.lowStockProducts().length;
    return { revenue, expenses, profit, ordersToday, stockAlerts };
  },

  simulateOrders(n=5, rangeDays=7){
    const products = State.getProducts();
    const customers = State.getCustomers();
    const whs = State.getWarehouses();
    for(let i=0;i<n;i++){
      const p = products[Math.floor(Math.random()*products.length)];
      const qty = 1 + Math.floor(Math.random()*2);
      const price = p.price;
      const cust = customers[Math.floor(Math.random()*customers.length)];
      const wh = whs[Math.floor(Math.random()*whs.length)].id;
      const color = ["black","olive","silver"][Math.floor(Math.random()*3)];
      const size = ["S","M","L","XL"][Math.floor(Math.random()*4)];
      const when = new Date(Date.now()-Math.random()*rangeDays*864e5);
      const items = [{productId:p.id, sku:p.sku, name:p.name, price, cogs:p.cogs, qty, color, size, warehouse:wh}];
      const order = State.placeOrder({customer: cust, items});
      // backdate
      const orders = State.getOrders();
      const o = orders.find(x=>x.id===order.id);
      o.date = when.toISOString();
      o.timeline[0].date = o.date;
      State.setOrders(orders);
    }
  },

  autoAdvanceOrderStatuses(){
    const orders = State.getOrders();
    const flow = ["Placed","Packed","Shipped","Delivered"];
    const now = Date.now();
    orders.forEach(o=>{
      const idx = flow.indexOf(o.status);
      if (idx<flow.length-1){
        const lastDate = new Date(o.timeline[o.timeline.length-1].date).getTime();
        if (now - lastDate > 30*1000){ // every 30s advance
          o.status = flow[idx+1];
          o.timeline.push({status:o.status, date:new Date().toISOString()});
        }
      }
      // randomly mark some as Returned
      if (o.status==="Delivered" && Math.random()<0.03){
        o.status = "Returned";
        o.timeline.push({status:"Returned", date:new Date().toISOString()});
      }
    });
    State.setOrders(orders);
  },

  addMessage({customerId, message, response}){
    const msgs = LS.get(KEYS.messages, []);
    msgs.push({id:"MSG"+Math.floor(Math.random()*1e6), customerId, message, response, date:new Date().toISOString()});
    LS.set(KEYS.messages, msgs);
  },

  resetAll(){
    Object.values(KEYS).forEach(k=>localStorage.removeItem(k));
  }
};

function parseCSV(text){
  const [head, ...rows] = text.trim().split(/\r?\n/);
  const cols = head.split(",");
  return rows.map(r=>{
    const vals = r.split(",");
    const o = {};
    cols.forEach((c,i)=>o[c.trim()] = isNaN(+vals[i]) ? vals[i] : +vals[i]);
    return o;
  });
}