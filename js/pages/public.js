import { State } from "../state.js";
import { UI } from "../ui.js";
import { Config } from "../config.js";

export const PublicPages = {
  home(){
    const products = State.getProducts();
    const low = State.lowStockProducts().map(p=>p.id);
    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="hero">
        <div>
          <h1>${Config.tagline}</h1>
          <p>Technical, tailored, and versatile. Designed by ${Config.founders.join(" & ")}.</p>
          <div class="cta-row">
            <a class="btn" href="#/">Shop Pants</a>
            <a class="btn secondary" href="#/blog">Read our Story</a>
          </div>
          <div class="lang-toggle">
            <label>Language</label>
            <select id="lang-select">
              <option value="en">English</option>
              <option value="bn">Bengali</option>
            </select>
          </div>
        </div>
        <div>
          <img src="assets/hero-pants.jpg" alt="MAU Pants" style="width:100%;border-radius:12px;border:1px solid #eee"/>
        </div>
      </section>
      <h2 style="margin-top:20px">Featured</h2>
      <div class="grid">
        ${products.map(p=>`
          <div class="card">
            <img src="${p.images[0]}" alt="${p.name}" />
            <div class="p">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${p.name}</strong>
                <span class="price">${UI.fmt(p.price)}</span>
              </div>
              <div class="muted">${p.colors.join(", ")} · ${p.sizes.join(", ")}</div>
              ${low.includes(p.id) ? `<div class="badge-soft" style="display:inline-block;margin-top:8px">Low stock</div>` : ""}
              <div style="margin-top:8px">
                <a class="btn ghost" href="#/product/${p.id}">View</a>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
      <section style="margin-top:24px">
        <h3>About</h3>
        <p>MAU Wear is built on a simple idea: better pants, better life. Founded by ${Config.founders.join(" & ")}.</p>
        <p class="muted">Testimonials coming soon…</p>
      </section>
    `;
    const langSelect = UI.el("lang-select");
    langSelect.value = State.getSettings().language;
    langSelect.onchange = ()=> State.setSettings({language: langSelect.value});
  },

  product(productId){
    const p = State.getProduct(productId);
    const app = document.getElementById("app");
    const whs = State.getWarehouses();
    app.innerHTML = `
      <div class="product-detail">
        <div>
          <img src="${p.images[0]}" alt="${p.name}" style="width:100%;border-radius:12px;border:1px solid #eee;"/>
          <div style="display:flex;gap:8px;margin-top:6px">
            ${p.images.slice(1).map(src=>`<img src="${src}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;border:1px solid #eee"/>`).join("")}
          </div>
        </div>
        <div>
          <h2>${p.name}</h2>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
            <span class="price">${UI.fmt(p.price)}</span>
            <span class="muted">SKU: ${p.sku}</span>
          </div>
          <div>Colors</div>
          <div class="swatches">
            ${p.colors.map(c=>`<div class="swatch" data-color="${c}" title="${c}"></div>`).join("")}
          </div>
          <div>Size</div>
          <div class="size-row">${p.sizes.map(s=>`<div class="size" data-size="${s}">${s}</div>`).join("")}</div>
          <div>Warehouse</div>
          <div class="warehouse-row">${State.getWarehouses().map(w=>`<div class="size" data-warehouse="${w.id}">${w.name}</div>`).join("")}</div>

          <button id="add-to-cart" class="btn" style="margin-top:10px">Add to Cart</button>
          <div style="margin-top:18px">
            <details>
              <summary>Size chart</summary>
              <table class="table" style="margin-top:10px;max-width:420px">
                <tr><th>Size</th><th>Waist (in)</th><th>Inseam (in)</th></tr>
                <tr><td>S</td><td>28-30</td><td>28</td></tr>
                <tr><td>M</td><td>30-32</td><td>30</td></tr>
                <tr><td>L</td><td>32-34</td><td>32</td></tr>
                <tr><td>XL</td><td>34-36</td><td>32</td></tr>
              </table>
            </details>
          </div>
        </div>
      </div>
    `;

    let selected = { color: p.colors[0], size: p.sizes[0], warehouse: State.getWarehouses()[0].id };

    // handlers
    document.querySelectorAll(".swatch").forEach(el=>{
      if (el.dataset.color===selected.color) el.classList.add("active");
      el.onclick = ()=>{ document.querySelectorAll(".swatch").forEach(x=>x.classList.remove("active")); el.classList.add("active"); selected.color=el.dataset.color; };
    });
    document.querySelectorAll(".size-row .size").forEach(el=>{
      if (el.dataset.size===selected.size) el.classList.add("active");
      el.onclick = ()=>{ document.querySelectorAll(".size-row .size").forEach(x=>x.classList.remove("active")); el.classList.add("active"); selected.size=el.dataset.size; };
    });
    document.querySelectorAll(".warehouse-row .size").forEach(el=>{
      if (el.dataset.warehouse===selected.warehouse) el.classList.add("active");
      el.onclick = ()=>{ document.querySelectorAll(".warehouse-row .size").forEach(x=>x.classList.remove("active")); el.classList.add("active"); selected.warehouse=el.dataset.warehouse; };
    });

    document.getElementById("add-to-cart").onclick = ()=>{
      State.addToCart({
        productId: p.id, sku: p.sku, name: p.name, price: p.price, cogs: p.cogs,
        color: selected.color, size: selected.size, warehouse: selected.warehouse, qty: 1, image: p.images[0]
      });
      updateCartCount();
      UI.toast("Added to cart", "success");
    };
  },

  cart(){
    const app = document.getElementById("app");
    const cart = State.getCart();
    const total = cart.reduce((s,i)=>s+i.price*i.qty,0);
    app.innerHTML = `
      <h2>Your Cart</h2>
      ${cart.length===0 ? `<p class="muted">Your cart is empty.</p>` : `
        <table class="table">
          <tr><th>Item</th><th>Variant</th><th>Qty</th><th>Price</th></tr>
          ${cart.map(i=>`
            <tr>
              <td>${i.name}</td>
              <td>${i.color} / ${i.size} / ${i.warehouse}</td>
              <td>${i.qty}</td>
              <td>${UI.fmt(i.price*i.qty)}</td>
            </tr>
          `).join("")}
        </table>
        <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center">
          <strong>Subtotal</strong><span>${UI.fmt(total)}</span>
        </div>
        <div style="margin-top:16px">
          <a class="btn" href="#/checkout">Proceed to Checkout</a>
          <button class="btn secondary" id="clear-cart">Clear Cart</button>
        </div>
      `}
    `;
    const clearBtn = document.getElementById("clear-cart");
    if (clearBtn) clearBtn.onclick = ()=>{ State.setCart([]); PublicPages.cart(); updateCartCount(); }
  },

  checkout(){
    const app = document.getElementById("app");
    const cart = State.getCart();
    if (cart.length===0){ location.hash="#/cart"; return; }
    const subtotal = cart.reduce((s,i)=>s+i.price*i.qty,0);
    const tax = +(subtotal*(State.getSettings().pricing.taxRate||0.18)).toFixed(2);
    const total = +(subtotal+tax).toFixed(2);
    app.innerHTML = `
      <h2>Checkout</h2>
      <div class="grid">
        <div class="card p">
          <h3>Order Summary</h3>
          <ul>
            ${cart.map(i=>`<li>${i.name} (${i.color}/${i.size}) x ${i.qty} — ${UI.fmt(i.price*i.qty)}</li>`).join("")}
          </ul>
          <p>Subtotal: ${UI.fmt(subtotal)}<br/>Tax: ${UI.fmt(tax)}<br/><strong>Total: ${UI.fmt(total)}</strong></p>
        </div>
        <div class="card p">
          <h3>Shipping</h3>
          <input id="chk-name" placeholder="Full name" style="width:100%;margin-bottom:8px"/>
          <input id="chk-email" placeholder="Email" style="width:100%;margin-bottom:8px"/>
          <input id="chk-address" placeholder="Shipping address" style="width:100%;margin-bottom:8px"/>
          <button id="place-order" class="btn">Place Order</button>
        </div>
      </div>
    `;
    document.getElementById("place-order").onclick = ()=>{
      const customer = { id: "CUSTGUEST", name: document.getElementById("chk-name").value || "Guest", email: document.getElementById("chk-email").value || "guest@example.com" };
      const order = State.placeOrder({customer, items: cart});
      // Low-stock alerts after order
      State.lowStockProducts().forEach(p=>{
        UI.toast(`Low stock: ${p.name}`, "warn");
      });
      updateCartCount();
      UI.toast(`Order ${order.id} placed!`, "success");
      location.hash = "#/admin/orders";
    };
  },

  blog(){
    const app = document.getElementById("app");
    const posts = State.getBlog();
    const lang = State.getSettings().language;
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2>MAU Journal</h2>
        <div class="lang-toggle">
          <label>Language</label>
          <select id="lang-select">
            <option value="en">English</option>
            <option value="bn">Bengali</option>
          </select>
        </div>
      </div>
      <div>
        ${posts.map(p=>`
          <article class="card p" style="margin-bottom:12px">
            <h3>${p["title_"+lang]}</h3>
            <div class="muted">${new Date(p.date).toLocaleDateString()} • ${p.author}</div>
            <p style="white-space:pre-wrap">${p["body_"+lang]}</p>
          </article>
        `).join("")}
      </div>
    `;
    const sel = UI.el("lang-select");
    sel.value = lang;
    sel.onchange = ()=>{ State.setSettings({language: sel.value}); PublicPages.blog(); };
  }
};

export function updateCartCount(){
  const n = State.getCart().length;
  const el = document.getElementById("cart-count");
  if (el) el.textContent = n;
}