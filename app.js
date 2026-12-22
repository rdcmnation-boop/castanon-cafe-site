{
  const ORDERING_OPEN = false;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const money = n => "$" + n.toFixed(2);
  const products = [
    {id:"north", name:"Organic Peru, Medium Roast", from:"Single-origin Peru · 12 oz", notes:"Smooth and sweet, with chocolate and a hint of tropical fruit. Great for drip, pour-over and espresso.", price:17.99, grind:true},
    {id:"tasting", name:"Tasting bag", from:"Organic Peru · 2 oz", notes:"Enough for a few cups to share with a friend or coworker. Just $0.99 with any 12 oz bag during our launch.", price:6.99, grind:false, anchor:"tasting"}
  ];
  const grinds = ["Whole bean","Ground for drip","Ground for espresso"];
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem("castanon-cart") || "[]"); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(c => c && products.some(p => p.id === c.id));
  const save = () => { try { localStorage.setItem("castanon-cart", JSON.stringify(cart)); } catch (e) {} };

  if ($("shop-list")) {
    $("shop-list").innerHTML = products.map(p => `
      <article class="card"${p.anchor ? ` id="${p.anchor}"` : ""}>
        <span class="tag">${esc(p.from)}</span>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.notes)}</p>
        <span class="price">${money(p.price)}</span>
        ${p.grind ? `<label>Grind<select id="g-${p.id}">${grinds.map(g => `<option>${esc(g)}</option>`).join("")}</select></label>` : `<span class="tag">Ground for drip</span>`}
        ${ORDERING_OPEN ? `<button class="btn gold" type="button" data-add="${p.id}">Add to cart</button>` : `<button class="btn gold" type="button" disabled>Coming soon</button>`}
      </article>`).join("");
  }

  const render = () => {
    const count = cart.reduce((a, c) => a + c.qty, 0);
    if ($("cart-count")) $("cart-count").textContent = count;
    if (!$("cart-list")) return;
    $("cart-list").innerHTML = cart.map((c, i) => {
      const p = products.find(x => x.id === c.id);
      if (!p) return "";
      return `<li><span><b>${esc(p.name)}</b><br><small>${esc(c.grind)} · ${money(p.price)} each</small></span>
        <span class="qty"><button type="button" aria-label="One less ${esc(p.name)}" data-dec="${i}">−</button><span>${c.qty}</span><button type="button" aria-label="One more ${esc(p.name)}" data-inc="${i}">+</button></span></li>`;
    }).join("");
    let sub = cart.reduce((a, c) => { const p = products.find(x => x.id === c.id); return a + (p ? p.price * c.qty : 0); }, 0);
    const offer = cart.some(c => c.id !== "tasting") && cart.some(c => c.id === "tasting") ? 6.99 - 0.99 : 0;
    sub -= offer;
    $("offer-line").hidden = !offer;
    $("cart-sub").textContent = money(sub);
    const ship = count > 0 ? parseFloat($("ship").value) : 0;
    $("cart-ship").textContent = money(ship);
    $("cart-total").textContent = money(sub + ship);
    $("cart-empty").hidden = count > 0;
    if ($("checkout")) { $("checkout").disabled = !ORDERING_OPEN || count === 0; if (!ORDERING_OPEN) $("checkout").textContent = "Ordering opens soon"; }
    if ($("pay-row")) $("pay-row").hidden = !ORDERING_OPEN;
  };

  const orderText = () => {
    const lines = ["Hi Castanon Café, I'd like to order:", ""];
    let sub = 0;
    cart.forEach(c => {
      const p = products.find(x => x.id === c.id);
      if (!p) return;
      sub += p.price * c.qty;
      lines.push(`- ${c.qty} x ${p.name}${p.grind ? " (" + c.grind + ")" : ""}, ${money(p.price * c.qty)}`);
    });
    const offer = cart.some(c => c.id !== "tasting") && cart.some(c => c.id === "tasting") ? 6.99 - 0.99 : 0;
    if (offer) { lines.push(`- Launch offer: tasting bag for $0.99, -${money(offer)}`); sub -= offer; }
    const sel = $("ship");
    const ship = parseFloat(sel.value);
    const shipName = sel.options[sel.selectedIndex].text.replace(/, \$[0-9.]+$/, "").replace(/^We deliver: /, "We deliver to ");
    lines.push("", `Subtotal: ${money(sub)}`, `Delivery: ${shipName}, ${money(ship)}`, `Total: ${money(sub + ship)}`, "",
      "Name:", "Phone:", "Delivery address:", "Best day and time:", "", "I'll pay: by card / when you deliver", "", "Thank you!");
    return lines.join("\n");
  };

  document.addEventListener("click", e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.add) {
      const p = products.find(x => x.id === t.dataset.add);
      const sel = $("g-" + p.id);
      const grind = sel ? sel.value : "Ground for drip";
      const found = cart.find(c => c.id === p.id && c.grind === grind);
      if (found) found.qty += 1; else cart.push({id:p.id, grind, qty:1});
      save(); render();
      t.textContent = "Added";
      setTimeout(() => { t.textContent = "Add to cart"; }, 1200);
    } else if (t.dataset.inc) {
      cart[+t.dataset.inc].qty += 1; save(); render();
    } else if (t.dataset.dec) {
      const i = +t.dataset.dec; cart[i].qty -= 1; if (cart[i].qty <= 0) cart.splice(i, 1); save(); render();
    }
  });
  if ($("ship")) $("ship").addEventListener("change", render);
  if ($("checkout")) $("checkout").addEventListener("click", () => {
    if (!ORDERING_OPEN || !cart.length) return;
    const text = orderText();
    $("order-text").value = text;
    $("order-copy").hidden = false;
    window.location.href = "mailto:hello@castanoncafe.com?subject=" + encodeURIComponent("Castanon Café order") + "&body=" + encodeURIComponent(text);
  });
  if ($("copy-order")) $("copy-order").addEventListener("click", e => {
    const t = $("order-text");
    t.select();
    const done = () => { e.target.textContent = "Copied"; setTimeout(() => { e.target.textContent = "Copy my order"; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, () => { document.execCommand("copy"); done(); });
    else { document.execCommand("copy"); done(); }
  });
  if ($("news-form")) $("news-form").addEventListener("submit", e => e.preventDefault());
  render();

  if ($("menu")) {
    const menu = [
      {title:"Peruvian favorites", items:[["Peruvian black coffee","12 oz"],["Café con leche","12 oz"],["Latte","12 oz"],["Lucuma latte","Peru's caramel-like fruit"],["Cold brew","16 oz"],["Iced latte","16 oz"]]},
      {title:"American classics", items:[["Drip coffee","12 oz or 16 oz"],["Iced coffee","16 oz"],["Flavored latte","Vanilla, caramel or hazelnut"],["Flavored iced latte","Vanilla, caramel or hazelnut"]]}
    ];
    $("menu").innerHTML = menu.map(g => `
      <div><h3>${esc(g.title)}</h3><ul>${g.items.map(([n,d]) => `<li><span><b>${esc(n)}</b><small>${esc(d)}</small></span><span class="tag">Coming soon</span></li>`).join("")}</ul></div>`).join("");
  }
  if ($("why-list")) {
    $("why-list").innerHTML = [
      ["Organic, single-origin Peru","One origin in every bag, where the chains mostly sell blends."],
      ["Small-batch roasts","Roasted a few pounds at a time in Sunrise, Florida."],
      ["Roast date on every bag","So you always know how fresh it is."],
      ["Delivered by us","Hand-delivered across Broward and Miami-Dade soon after roasting, or shipped anywhere in the US."]
    ].map(([h,p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("");
  }
  if ($("soon-list")) {
    $("soon-list").innerHTML = [
      ["Fresh beans every month","A bean subscription with freshly roasted Peruvian coffee at your door."],
      ["Coffee drinks","Lattes, cold brew and the drinks above, once our café kitchen opens."]
    ].map(([h,p]) => `<article class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("");
  }
}
