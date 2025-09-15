# MAU Wear — Demo Shop + Admin Simulator

Redefining Pants. Redefining Confidence.

Option A: Static bundle (HTML/CSS/JS). Uses LocalStorage for persistence. No real payments or backend.

Run
- Serve statically (fetch requires http): 
  - npm i -g http-server
  - http-server .
  - open http://localhost:8080

Features
- Public: Home, Product detail (images, sizes, color swatches), Cart/Checkout (mock), Blog bilingual toggle (English/Bengali)
- Admin: Dashboard KPIs, Suppliers (CSV), PO simulator (Pending→Confirmed→Received), HR list
- CRM: customer profiles, order history, notes/messages log
- Inventory: stock levels per warehouse, low-stock alerts, Auto-Reorder (creates PO)
- Analytics: Chart.js (daily sales, best-selling SKUs, returns %), date range, simulate N orders, ad ROI widget
- Compliance/Security: fake GST filing → downloadable PDF; SSL/Trust badges; role-based UI hint (Admin/Viewer)
- AI Tools: chatbot widget (preprogrammed replies), demand forecast (mock MA)
- Data Generator: simulate orders from Dashboard or Analytics
- Toggle pricing/COGS: Settings → instant Profit KPI effect
- Extras: Pitch Deck mode (Settings), Export monthly revenue PDF, tiny animations

Config
- Edit js/config.js to change brand, tagline, founders, colors, warehouses, low-stock threshold.
- Watermark "Crafted by Àrî" is in footer (index.html).
- Founders shown on Home/About and footer via config.js (UI.setBranding).

Data
- Initial demo data in /data. On first run, it seeds LocalStorage.
- Reset data: Admin → Settings → Reset Demo Data (or run in console: State.resetAll()).

Acceptance Checklist
- Landing page uses brand tokens/layout (config + CSS variables)
- Add to cart → Checkout → order appears under Admin → Orders
- Stock decrements and low-stock toasts after placing order
- Charts update after simulating orders
- Footer shows “Crafted by Àrî” and founders appear on About
- Blog toggle EN/BN works

Notes
- For local file images, drop your own placeholders into /assets with the given names.
- Auto-order status updates every few seconds for demo (Placed→Packed→Shipped→Delivered, with a small chance of Returned).
- Viewer role disables mutating actions (adjust stock, create PO).

License
- Demo only. No real payment processing, tax advice, or PII. 