/** A tiny made-up storefront rendered into the preview with srcDoc. Its links and buttons post messages to the page. */

const PAGES: Record<string, { title: string; body: string }> = {
  "/": {
    title: "Hillside Tea",
    body: `<section class="hero"><p class="eyebrow">New harvest</p><h1>Loose-leaf tea, shipped the week it is packed.</h1><p>Small batches from three family gardens. Free shipping over 40.</p><a class="btn" href="/shop" data-nav>Shop the harvest</a></section>
<section class="grid" aria-label="Featured teas">${["Morning oolong", "Smoked black", "Jasmine pearls"].map((t, i) => `<article class="card"><div class="swatch s${i}"></div><h2>${t}</h2><p>From 12.00</p></article>`).join("")}</section>`,
  },
  "/shop": {
    title: "Shop · Hillside Tea",
    body: `<h1>Shop</h1><p>Every tea comes in 50 g and 100 g tins.</p><ul class="list">${["Morning oolong", "Smoked black", "Jasmine pearls", "Mountain green"].map((t) => `<li><span>${t}</span><button type="button" data-add="${t}">Add to cart</button></li>`).join("")}</ul><a class="btn" href="/checkout" data-nav>Go to checkout</a>`,
  },
  "/checkout": {
    title: "Checkout · Hillside Tea",
    body: `<h1>Checkout</h1><form><label>Email<input type="email" value="sam@example.com"></label><label>Postcode<input value="SW1A 1AA"></label><button type="button" data-pay>Pay 24.00</button></form>`,
  },
};

export const DEMO_PATHS = Object.keys(PAGES);

/** The full document for a path of the demo site (unknown paths get a 404 page). */
export function demoPage(url: string): string {
  const path = url.replace(/^https?:\/\/[^/]+/, "") || "/";
  const page = PAGES[path] ?? { title: "Not found · Hillside Tea", body: `<h1>404</h1><p>There is no page at <code>${path.replace(/</g, "&lt;")}</code>.</p><a class="btn" href="/" data-nav>Back home</a>` };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${page.title}</title><style>
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,sans-serif;color:#1c1917;background:#fafaf9}
header{display:flex;align-items:center;gap:20px;padding:14px 24px;border-bottom:1px solid #e7e5e4;background:#fff}
header strong{margin-right:auto}nav a{color:#44403c;text-decoration:none;margin-left:16px}nav a:hover{text-decoration:underline}
main{max-width:860px;margin:0 auto;padding:28px 24px}h1{font-size:28px;line-height:1.2;margin:0 0 10px}
.hero{padding:12px 0 24px}.eyebrow{font-size:13px;font-weight:600;color:#9a3412;margin:0 0 6px}
.btn,button{display:inline-block;background:#1c1917;color:#fff;border:0;border-radius:8px;padding:9px 14px;font:inherit;font-size:14px;text-decoration:none;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}.card{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px}
.card h2{font-size:15px;margin:10px 0 2px}.card p{margin:0;color:#57534e;font-size:14px}.swatch{height:90px;border-radius:8px}
.s0{background:#d6d3a1}.s1{background:#a8a29e}.s2{background:#e7e5c8}
.list{list-style:none;padding:0;margin:18px 0;display:grid;gap:8px}.list li{display:flex;justify-content:space-between;align-items:center;background:#fff;border:1px solid #e7e5e4;border-radius:10px;padding:10px 12px}
form{display:grid;gap:12px;max-width:340px}label{display:grid;gap:4px;font-size:14px;color:#44403c}input{font:inherit;padding:8px 10px;border:1px solid #a8a29e;border-radius:8px}
:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
</style></head><body><header><strong>Hillside Tea</strong><nav aria-label="Main"><a href="/" data-nav>Home</a><a href="/shop" data-nav>Shop</a><a href="/checkout" data-nav>Checkout</a></nav></header><main>${page.body}</main>
<script>
const post=(m)=>parent.postMessage(Object.assign({__suPreview:true},m),"*");
document.addEventListener("click",(e)=>{const a=e.target.closest("[data-nav]");if(a){e.preventDefault();post({type:"nav",path:a.getAttribute("href")});return}
const add=e.target.closest("[data-add]");if(add){post({type:"log",level:"log",message:"cart: added "+add.dataset.add,source:"shop.js:12"});add.textContent="Added";}
if(e.target.closest("[data-pay]")){post({type:"log",level:"error",message:"TypeError: Cannot read properties of undefined (reading 'amount')\\n    at pay (checkout.js:31:18)",source:"checkout.js:31"});}});
post({type:"log",level:"info",message:"rendered ${path.replace(/[^\w/-]/g, "")}",source:"router.js:4"});
${path === "/checkout" ? `post({type:"log",level:"warn",message:"Postcode field has no autocomplete attribute",source:"checkout.js:8"});` : ""}
</script></body></html>`;
}
