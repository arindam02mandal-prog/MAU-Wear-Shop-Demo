import { State } from "./state.js";

let salesLine, bestBar, returnsPie;

export const Charts = {
  renderAll(rangeDays=30){
    Charts.sales(rangeDays);
    Charts.bestSelling(rangeDays);
    Charts.returns(rangeDays);
  },

  sales(rangeDays){
    const ctx = getCtx("chart-sales");
    if (!ctx) return;
    const end = new Date();
    const start = new Date(Date.now()-rangeDays*864e5);
    const orders = State.getOrders().filter(o=>{
      const d = new Date(o.date);
      return d>=start && d<=end;
    });
    const days = [];
    for(let d=new Date(start); d<=end; d=new Date(d.getTime()+864e5)){
      days.push(d.toISOString().slice(0,10));
    }
    const totals = days.map(day=>{
      const sum = orders.filter(o=>o.date.slice(0,10)===day)
        .reduce((s,o)=>s+o.total,0);
      return +(sum.toFixed(2));
    });
    salesLine?.destroy();
    salesLine = new Chart(ctx, {
      type:'line',
      data:{ labels: days, datasets:[{label:'Daily Sales', data: totals, borderColor:'#00A37A', backgroundColor:'rgba(0,163,122,.1)'}]},
      options:{responsive:true, scales:{y:{beginAtZero:true}}}
    });
  },

  bestSelling(rangeDays){
    const ctx = getCtx("chart-best");
    if (!ctx) return;
    const end = new Date();
    const start = new Date(Date.now()-rangeDays*864e5);
    const orders = State.getOrders().filter(o=>{
      const d = new Date(o.date);
      return d>=start && d<=end;
    });
    const skuMap = {};
    orders.forEach(o=>o.items.forEach(i=>{
      skuMap[i.sku] = (skuMap[i.sku]||0) + i.qty;
    }));
    const labels = Object.keys(skuMap);
    const values = Object.values(skuMap);
    bestBar?.destroy();
    bestBar = new Chart(ctx, {
      type:'bar',
      data:{labels, datasets:[{label:'Units Sold', data: values, backgroundColor:'#111827'}]},
      options:{responsive:true}
    });
  },

  returns(rangeDays){
    const ctx = getCtx("chart-returns");
    if (!ctx) return;
    const end = new Date();
    const start = new Date(Date.now()-rangeDays*864e5);
    const orders = State.getOrders().filter(o=>{
      const d = new Date(o.date);
      return d>=start && d<=end;
    });
    const total = orders.length || 1;
    const returned = orders.filter(o=>o.status==="Returned").length;
    const pctRet = Math.round((returned/total)*100);
    returnsPie?.destroy();
    returnsPie = new Chart(ctx, {
      type:'pie',
      data:{
        labels:['Returned','Kept'],
        datasets:[{data:[returned, total-returned], backgroundColor:['#EF4444','#10B981']}]
      },
      options:{responsive:true}
    });
    return pctRet;
  }
};

function getCtx(id){
  const c = document.getElementById(id);
  return c ? c.getContext("2d") : null;
}