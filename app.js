{
  const ORDERING_OPEN = false;
  // Stripe Payment Links from the RDCM NATION, INC. Stripe account. Paste each link here; no secret keys go on the site.
  const STRIPE_LINKS = {
    pickup: "https://buy.stripe.com/7sY7sK7r34Ggdrx62Sfbq01",          // bag $9.95, free pickup in Sunrise
    delivery: "https://buy.stripe.com/9B65kC9zb6Ooafl4YOfbq02",        // bag $9.95 + $7.95 same-day delivery (Broward, Miami-Dade, Palm Beach)
    memberDelivery: "https://buy.stripe.com/6oUeVcdPrc8I739gHwfbq03",  // bag $9.95, free delivery for Castanon Club members
    usps: "https://buy.stripe.com/28E8wO8v7c8I9bh3UKfbq04",            // bag $9.95 + $7.95 USPS shipping
    club: "https://buy.stripe.com/fZucN4dPr0q04V19f4fbq05"             // Castanon Club, $5.95 a month subscription
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const money = n => "$" + n.toFixed(2);
  const products = [
    {id:"north", name:"Peru, Medium Roast", from:"Single-origin Peru · 12 oz", notes:"Smooth body with chocolate and a hint of tropical fruit. Ground for your drip coffee maker.", price:9.95, grind:false}
  ];
  const priceOf = p => p.price;
  const isMember = () => !!($("member") && $("member").checked);
  const isUSPS = () => { const o = $("ship").selectedOptions[0]; return !!(o && o.dataset.ship); };
  const shipCost = () => (isMember() && !isUSPS()) ? 0 : (parseFloat($("ship").value) || 0);
  const grinds = ["Ground for coffee makers"];
  const checkoutLink = () => {
    const o = $("ship") && $("ship").selectedOptions[0];
    if (!o) return "";
    let key = o.dataset.link;
    if (key === "delivery" && isMember()) key = "memberDelivery";
    return STRIPE_LINKS[key] || "";
  };
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem("castanon-cart") || "[]"); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(c => c && products.some(p => p.id === c.id)).map(c => ({...c, grind:"Ground for coffee makers"}));
  const save = () => { try { localStorage.setItem("castanon-cart", JSON.stringify(cart)); } catch (e) {} };

  if ($("shop-list")) {
    $("shop-list").innerHTML = products.map(p => `
      <article class="card"${p.anchor ? ` id="${p.anchor}"` : ""}>
        <span class="tag">${esc(p.from)}</span>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.notes)}</p>
        <span class="price">${money(p.price)}</span><span class="tag">Free pickup in Sunrise. Delivery or shipping $7.95 anywhere in the USA</span>
        ${p.grind ? `<label>Grind<select id="g-${p.id}">${grinds.map(g => `<option>${esc(g)}</option>`).join("")}</select></label>` : `<span class="tag">Ground for coffee makers</span>`}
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
      return `<li><span><b>${esc(p.name)}</b><br><small>${esc(c.grind)} · ${money(priceOf(p))} each</small></span>
        <span class="qty"><button type="button" aria-label="One less ${esc(p.name)}" data-dec="${i}">−</button><span>${c.qty}</span><button type="button" aria-label="One more ${esc(p.name)}" data-inc="${i}">+</button></span></li>`;
    }).join("");
    const sub = cart.reduce((a, c) => { const p = products.find(x => x.id === c.id); return a + (p ? priceOf(p) * c.qty : 0); }, 0);
    $("cart-sub").textContent = money(sub);
    const ship = count > 0 ? shipCost() : 0;
    $("cart-ship").textContent = money(ship);
    $("cart-total").textContent = money(sub + ship);
    $("cart-empty").hidden = count > 0;
    if ($("checkout")) { $("checkout").disabled = !ORDERING_OPEN || count === 0 || !checkoutLink(); if (!ORDERING_OPEN) $("checkout").textContent = "Ordering opens soon"; }
    if ($("checkout-note")) $("checkout-note").hidden = !ORDERING_OPEN;
  };

  document.addEventListener("click", e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.add) {
      const p = products.find(x => x.id === t.dataset.add);
      const sel = $("g-" + p.id);
      const grind = sel ? sel.value : "Ground for coffee makers";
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
  if ($("member")) $("member").addEventListener("change", render);
  if ($("checkout")) $("checkout").addEventListener("click", () => {
    const link = checkoutLink();
    if (!ORDERING_OPEN || !cart.length || !link) return;
    window.open(link, "_blank", "noopener");
  });
  if ($("club-join") && ORDERING_OPEN && STRIPE_LINKS.club) {
    const b = $("club-join"); b.disabled = false; b.textContent = "Join Castanon Club";
    b.addEventListener("click", () => window.open(STRIPE_LINKS.club, "_blank", "noopener"));
  }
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
      ["Single-origin Peru","100% Arabica from the Andes of Peru, never a blend."],
      ["Small batches","Crafted a few pounds at a time for a smooth, refined cup."],
            ["Pickup, delivery or shipping","Free pickup in Sunrise, delivery across Broward, Miami-Dade and Palm Beach, or shipped anywhere in the USA."]
    ].map(([h,p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("");
  }
  if ($("soon-list")) {
    $("soon-list").innerHTML = [
      ["Fresh beans every month","A bean subscription with freshly roasted Peruvian coffee at your door."],
      ["Coffee drinks","Lattes, cold brew and the drinks above, once our café kitchen opens."]
    ].map(([h,p]) => `<article class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("");
  }
}
