import { supabase } from "./supabase-config.js";

/* FU — FASHION UNFOLDED STORE */

const $ = (selector, root = document) => root.querySelector(selector);

const money = value =>
  "Rs. " + Number(value || 0).toLocaleString("en-PK");

const escapeHTML = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

const safeImage = value => {
  try {
    const url = new URL(String(value || ""), location.href);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
};

let products = [];
let bag = JSON.parse(localStorage.getItem("fu_bag") || "[]");
let selectedProduct = null;
let selectedImage = 0;
let quantity = 1;

/* STORE FILTERS */

const storeFilters = {
  gender: "all",
  style: "all",
  product: "all"
};

const normalize = value => String(value || "").trim().toLowerCase();

function getProductType(product) {
  const savedType = normalize(product.product_type);

  if (savedType === "shawl" || savedType === "suit") {
    return savedType;
  }

  const categoryText = normalize(
    `${product.category || ""} ${product.name || ""}`
  );

  return /shawl|pashmina/i.test(categoryText) ? "shawl" : "suit";
}

function getGender(product) {
  const value = normalize(product.gender);

  if (["men", "man", "male", "mens", "men's"].includes(value)) return "men";
  if (["women", "woman", "female", "womens", "women's"].includes(value)) return "women";

  return value;
}

function getStyle(product) {
  const value = normalize(product.style_type);

  if (["traditional", "classic", "ethnic"].includes(value)) return "traditional";
  if (["western", "modern"].includes(value)) return "western";

  return value;
}

function getFilteredProducts() {
  return products.filter(product => {
    const matchesGender =
      storeFilters.gender === "all" ||
      getGender(product) === storeFilters.gender;

    const matchesStyle =
      storeFilters.style === "all" ||
      getStyle(product) === storeFilters.style;

    const matchesProduct =
      storeFilters.product === "all" ||
      getProductType(product) === storeFilters.product;

    return matchesGender && matchesStyle && matchesProduct;
  });
}

function ensureFilterBar() {
  const root = $("#products");
  if (!root || $("#fu-filter-bar")) return;

  const bar = document.createElement("div");
  bar.id = "fu-filter-bar";
  bar.className = "fu-filter-bar";

  bar.innerHTML = `
    <div class="fu-filter-heading">
      <span>EXPLORE THE COLLECTION</span>
      <button type="button" id="fu-filter-reset">RESET FILTERS</button>
    </div>

    <div class="fu-filter-controls">
      <label>
        <span>Gender</span>
        <select id="fu-filter-gender">
          <option value="all">All</option>
          <option value="men">Men</option>
          <option value="women">Women</option>
        </select>
      </label>

      <label>
        <span>Style</span>
        <select id="fu-filter-style">
          <option value="all">All Styles</option>
          <option value="traditional">Traditional</option>
          <option value="western">Western</option>
        </select>
      </label>

      <label>
        <span>Product</span>
        <select id="fu-filter-product">
          <option value="all">All Products</option>
          <option value="shawl">Shawls</option>
          <option value="suit">Suits</option>
        </select>
      </label>
    </div>

    <p id="fu-filter-result" aria-live="polite"></p>
  `;

  root.parentNode.insertBefore(bar, root);

  $("#fu-filter-gender", bar).addEventListener("change", event => {
    storeFilters.gender = event.target.value;
    renderProducts();
  });

  $("#fu-filter-style", bar).addEventListener("change", event => {
    storeFilters.style = event.target.value;
    renderProducts();
  });

  $("#fu-filter-product", bar).addEventListener("change", event => {
    storeFilters.product = event.target.value;
    renderProducts();
  });

  $("#fu-filter-reset", bar).addEventListener("click", () => {
    storeFilters.gender = "all";
    storeFilters.style = "all";
    storeFilters.product = "all";

    $("#fu-filter-gender").value = "all";
    $("#fu-filter-style").value = "all";
    $("#fu-filter-product").value = "all";

    renderProducts();
  });
}

/* NOTIFICATIONS */

function notice(message) {
  if (typeof window.showNotice === "function") {
    window.showNotice(message);
  } else {
    alert(message);
  }
}

/* BAG STORAGE */

function saveBag() {
  localStorage.setItem("fu_bag", JSON.stringify(bag));
  renderBag();
}

/* PRODUCT IMAGES */

function productImages(product) {
  const gallery = Array.isArray(product.gallery_images)
    ? product.gallery_images
    : [];

  return [...new Set(
    [product.main_image, ...gallery].map(safeImage).filter(Boolean)
  )];
}

/* LOAD AND DISPLAY PRODUCTS */

function renderProducts() {
  const root = $("#products");
  if (!root) return;

  ensureFilterBar();

  const filtered = getFilteredProducts();

  const shawls = filtered.filter(product =>
    getProductType(product) === "shawl"
  );

  const suits = filtered.filter(product =>
    getProductType(product) === "suit"
  );

  function makeGrid(items, id, heading) {
    const section = document.createElement("section");

    section.className = "fu-live-products";
    section.id = id;

    section.innerHTML = `
      <h3 class="fu-live-heading">${escapeHTML(heading)}</h3>
      <div class="product-grid"></div>
    `;

    const grid = $(".product-grid", section);

    items.forEach(product => {
      const image = productImages(product)[0] || "";
      const card = document.createElement("article");

      card.className = "product-card";

      card.innerHTML = `
        <button class="fu-product-open" type="button">
          <div class="product-image">
            ${image ? `
              <img src="${escapeHTML(image)}"
                alt="${escapeHTML(product.name)}" loading="lazy">
            ` : ""}
          </div>

          <div class="product-info">
            <span class="product-category">
              ${escapeHTML(product.category || "FU COLLECTION")}
            </span>
            <h3>${escapeHTML(product.name)}</h3>
            <p>${money(product.selling_price)}</p>
            <span class="fu-view-label">VIEW DETAILS →</span>
          </div>
        </button>
      `;

      $(".fu-product-open", card).addEventListener(
        "click",
        () => openDetails(product)
      );

      grid.appendChild(card);
    });

    if (!items.length) {
      grid.innerHTML =
        '<p class="fu-empty">No products match these filters.</p>';
    }

    return section;
  }

  const sections = [];

  if (storeFilters.product !== "suit") {
    sections.push(makeGrid(shawls, "fu-live-shawls", "Shawls"));
  }

  if (storeFilters.product !== "shawl") {
    sections.push(makeGrid(suits, "fu-live-suits", "Suits"));
  }

  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "fu-empty fu-no-results";
    empty.textContent =
      "No products match these filters. Try changing or resetting the filters.";
    sections.push(empty);
  }

  root.replaceChildren(...sections);

  const result = $("#fu-filter-result");
  if (result) {
    result.textContent =
      `${filtered.length} product${filtered.length === 1 ? "" : "s"} found`;
  }
}
/* STORE STYLES */

function ensureStyles() {
  if ($("#fu-store-styles")) return;

  const style = document.createElement("style");
  style.id = "fu-store-styles";

  style.textContent = `
    .fu-filter-bar {
      margin: 28px 0 12px;
      padding: 18px;
      border: 1px solid #c5a36b55;
      background: #171612;
    }

    .fu-filter-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      color: #c5a36b;
      font-size: 11px;
      letter-spacing: 2px;
    }

    #fu-filter-reset {
      padding: 7px 10px;
      border: 1px solid #c5a36b88;
      background: transparent;
      color: #c5a36b;
      font-size: 10px;
      letter-spacing: 1px;
      cursor: pointer;
    }

    .fu-filter-controls {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .fu-filter-controls label {
      display: grid;
      gap: 7px;
      color: #d8d0c2;
      font-size: 12px;
    }

    .fu-filter-controls select {
      width: 100%;
      min-width: 0;
      padding: 11px 10px;
      border: 1px solid #c5a36b66;
      border-radius: 0;
      outline: none;
      background: #10100e;
      color: #f2eee5;
      font: inherit;
    }

    #fu-filter-result {
      margin: 12px 0 0;
      color: #aaa397;
      font-size: 11px;
    }

    .fu-live-heading {
      font: 500 32px 'Cormorant Garamond', serif;
      color: #c5a36b;
      margin: 28px 0 8px;
    }

    .fu-product-open {
      display: block;
      width: 100%;
      padding: 0;
      text-align: left;
      background: none;
      border: 0;
      color: inherit;
      cursor: pointer;
    }

    .fu-view-label {
      display: inline-block;
      margin-top: 10px;
      color: #c5a36b;
      font-size: 10px;
      letter-spacing: 1.5px;
    }

    .fu-empty {
      color: #aaa397;
      padding: 24px;
    }

    .fu-no-results {
      text-align: center;
      border: 1px solid #ffffff22;
    }

    .fu-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: #000c;
      display: grid;
      place-items: center;
      padding: 16px;
      overflow: auto;
    }

    .fu-modal {
      position: relative;
      width: min(900px, 100%);
      max-height: 94vh;
      overflow: auto;
      background: #191814;
      border: 1px solid #c5a36b66;
      padding: 22px;
      color: #f2eee5;
    }

    .fu-modal-close {
      position: absolute;
      right: 14px;
      top: 10px;
      border: 0;
      background: none;
      color: #fff;
      font-size: 30px;
      z-index: 2;
      cursor: pointer;
    }

    .fu-detail-layout {
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 26px;
      padding-top: 24px;
    }

    .fu-main-photo {
      width: 100%;
      aspect-ratio: 4/5;
      object-fit: cover;
      background: #292720;
    }

    .fu-thumbs {
      display: flex;
      gap: 8px;
      overflow: auto;
      margin-top: 10px;
    }

    .fu-thumbs button {
      width: 65px;
      height: 75px;
      flex: none;
      padding: 2px;
      background: none;
      border: 1px solid #777;
      cursor: pointer;
    }

    .fu-thumbs img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .fu-detail-copy h2 {
      font: 500 38px 'Cormorant Garamond', serif;
      margin: 8px 0;
    }

    .fu-detail-copy p {
      color: #c7c0b4;
      line-height: 1.8;
      margin: 12px 0;
    }

    .fu-detail-price {
      color: #c5a36b;
      font-size: 20px;
    }

    .fu-qty {
      display: flex;
      align-items: center;
      gap: 16px;
      margin: 20px 0;
    }

    .fu-qty button,
    .fu-action {
      padding: 11px 16px;
      border: 1px solid #c5a36b;
      background: #c5a36b;
      color: #171510;
      cursor: pointer;
    }

    .fu-action {
      width: 100%;
      margin-top: 10px;
      font-weight: 600;
    }

    .fu-action:disabled {
      opacity: .65;
      cursor: wait;
    }

    .fu-cart-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 0;
      border-bottom: 1px solid #ffffff22;
    }

    .fu-cart-row button {
      background: none;
      border: 0;
      color: #c5a36b;
      cursor: pointer;
    }

    .fu-checkout-form {
      display: grid;
      gap: 12px;
      margin-top: 18px;
    }

    .fu-checkout-form input,
    .fu-checkout-form textarea {
      width: 100%;
      padding: 13px;
      background: #11110f;
      border: 1px solid #ffffff33;
      color: #fff;
    }

    @media(max-width:650px) {
      .fu-filter-bar {
        padding: 13px;
      }

      .fu-filter-controls {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      .fu-filter-heading {
        align-items: flex-start;
      }

      .fu-detail-layout {
        grid-template-columns: 1fr;
      }

      .fu-modal {
        padding: 16px;
      }

      .fu-detail-copy h2 {
        font-size: 30px;
      }
    }
  `;

  document.head.appendChild(style);
}

/* PRODUCT DETAILS MODAL */

function ensureModal() {
  if ($("#fu-modal-backdrop")) return;

  const backdrop = document.createElement("div");

  backdrop.id = "fu-modal-backdrop";
  backdrop.className = "fu-modal-backdrop";
  backdrop.hidden = true;

  backdrop.innerHTML = `
    <section
      class="fu-modal"
      role="dialog"
      aria-modal="true"
      aria-label="FU product details"
    >
      <button
        class="fu-modal-close"
        type="button"
        aria-label="Close"
      >×</button>

      <div id="fu-modal-content"></div>
    </section>
  `;

  document.body.appendChild(backdrop);

  $(".fu-modal-close", backdrop).addEventListener(
    "click",
    closeModal
  );

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) closeModal();
  });
}

function showModal(html) {
  ensureModal();

  $("#fu-modal-content").innerHTML = html;
  $("#fu-modal-backdrop").hidden = false;

  document.body.style.overflow = "hidden";
}

function closeModal() {
  const backdrop = $("#fu-modal-backdrop");

  if (backdrop) backdrop.hidden = true;

  document.body.style.overflow = "";
}

/* PRODUCT DETAILS */

function openDetails(product) {
  selectedProduct = product;
  selectedImage = 0;
  quantity = 1;

  renderDetails();
}

function renderDetails() {
  const product = selectedProduct;
  if (!product) return;

  const images = productImages(product);
  const image = images[selectedImage] || "";

  showModal(`
    <div class="fu-detail-layout">
      <div>
        ${image ? `
          <img
            class="fu-main-photo"
            src="${escapeHTML(image)}"
            alt="${escapeHTML(product.name)}"
          >
        ` : '<div class="fu-main-photo"></div>'}

        <div class="fu-thumbs">
          ${images.map((src, index) => `
            <button
              type="button"
              data-image="${index}"
              aria-label="Photo ${index + 1}"
            >
              <img src="${escapeHTML(src)}" alt="">
            </button>
          `).join("")}
        </div>
      </div>

      <div class="fu-detail-copy">
        <span class="product-category">
          ${escapeHTML(product.category || "FU COLLECTION")}
        </span>

        <h2>${escapeHTML(product.name)}</h2>

        <div class="fu-detail-price">
          ${money(product.selling_price)}
        </div>

        <p>
          ${escapeHTML(product.description || "A timeless FU piece.")}
        </p>

        ${product.fabric ? `
          <p><strong>Fabric:</strong>
          ${escapeHTML(product.fabric)}</p>
        ` : ""}

        ${Array.isArray(product.sizes) && product.sizes.length ? `
          <p><strong>Sizes:</strong>
          ${escapeHTML(product.sizes.join(", "))}</p>
        ` : ""}

        ${Array.isArray(product.colors) && product.colors.length ? `
          <p><strong>Colors:</strong>
          ${escapeHTML(product.colors.join(", "))}</p>
        ` : ""}

        <div class="fu-qty">
          <button type="button" id="fu-qty-minus">−</button>
          <strong id="fu-qty-value">1</strong>
          <button type="button" id="fu-qty-plus">+</button>
        </div>

        <button class="fu-action" type="button" id="fu-add-bag">
          ADD TO BAG
        </button>
      </div>
    </div>
  `);

  $("#fu-modal-content")
    .querySelectorAll("[data-image]")
    .forEach(button => {
      button.addEventListener("click", () => {
        selectedImage = Number(button.dataset.image);
        renderDetails();
      });
    });

  $("#fu-qty-minus").addEventListener("click", () => {
    quantity = Math.max(1, quantity - 1);
    $("#fu-qty-value").textContent = quantity;
  });

  $("#fu-qty-plus").addEventListener("click", () => {
    quantity = Math.min(99, quantity + 1);
    $("#fu-qty-value").textContent = quantity;
  });

  $("#fu-add-bag").addEventListener("click", () => {
    const existing = bag.find(
      item => item.product_id === product.id
    );

    if (existing) {
      existing.quantity = Math.min(
        99,
        existing.quantity + quantity
      );
    } else {
      bag.push({
        product_id: product.id,
        name: product.name,
        price: Number(product.selling_price),
        quantity
      });
    }

    saveBag();
    closeModal();

    if (typeof window.toggleCart === "function") {
      window.toggleCart();
    }

    notice("Added to your bag.");
  });
}
/* BAG */

function renderBag() {
  const count = bag.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const total = bag.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if ($("#cart-count")) {
    $("#cart-count").textContent = count;
  }

  if ($("#cart-total")) {
    $("#cart-total").textContent = money(total);
  }

  const root = $("#cart-items");
  if (!root) return;

  root.innerHTML = bag.length
    ? bag.map((item, index) => `
        <div class="fu-cart-row">
          <span>
            ${escapeHTML(item.name)} × ${item.quantity}
            <br>
            <small>${money(item.price * item.quantity)}</small>
          </span>

          <button type="button" data-remove="${index}">
            Remove
          </button>
        </div>
      `).join("")
    : '<p class="empty-cart">Your bag is currently empty.</p>';

  root.querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () => {
      bag.splice(Number(button.dataset.remove), 1);
      saveBag();
    });
  });
}

/* GUEST CHECKOUT */

function openCheckout() {
  if (!bag.length) {
    return notice("Your bag is empty.");
  }

  showModal(`
    <h2 style="font-family:'Cormorant Garamond',serif">
      Guest Checkout
    </h2>

    <p>Cash on Delivery · No account required</p>

    <form class="fu-checkout-form" id="fu-checkout-form">
      <input name="name" placeholder="Full name" required maxlength="120">
      <input name="phone" type="tel" placeholder="Phone number" required maxlength="30">
      <input name="city" placeholder="City" required maxlength="100">

      <textarea
        name="address"
        placeholder="Full delivery address"
        required
        maxlength="500"
        rows="3"
      ></textarea>

      <input
        name="email"
        type="email"
        placeholder="Email (optional)"
        maxlength="160"
      >

      <p>
        <strong>
          Order total:
          ${money(bag.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
          ))}
        </strong>
      </p>

      <button class="fu-action" type="submit">
        PLACE ORDER · CASH ON DELIVERY
      </button>

      <p id="fu-order-status" role="status"></p>
    </form>
  `);

  $("#fu-checkout-form").addEventListener(
    "submit",
    submitOrder
  );
}

async function submitOrder(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  const status = $("#fu-order-status");
  const values = new FormData(form);

  button.disabled = true;
  button.textContent = "PLACING ORDER…";
  status.textContent = "";

  const { data, error } = await supabase.rpc(
    "place_guest_order",
    {
      p_customer_name: String(values.get("name") || "").trim(),
      p_phone: String(values.get("phone") || "").trim(),
      p_address: String(values.get("address") || "").trim(),
      p_city: String(values.get("city") || "").trim(),
      p_email: String(values.get("email") || "").trim(),
      p_items: bag.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }))
    }
  );

  if (error || !data?.success) {
    status.textContent =
      error?.message || "Order could not be placed. Please try again.";

    button.disabled = false;
    button.textContent = "PLACE ORDER · CASH ON DELIVERY";
    return;
  }

  bag = [];
  saveBag();

  form.innerHTML = `
    <h3>Thank you for your order.</h3>
    <p>Your order number is
      <strong>${escapeHTML(data.order_code || "")}</strong>
    </p>
    <p>Our team will contact you to confirm delivery.</p>
  `;
}

/* DATABASE PRODUCTS */

async function loadProducts() {
  const root = $("#products");

  if (root) {
    root.innerHTML =
      '<p class="fu-empty">Loading FU collection…</p>';
  }

  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      product_code,
      name,
      description,
      category,
      selling_price,
      main_image,
      gallery_images,
      fabric,
      sizes,
      colors,
      is_featured,
      is_new_arrival,
      is_active,
      gender,
      style_type,
      product_type
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    if (root) {
      root.innerHTML =
        '<p class="fu-empty">Products could not be loaded. Please refresh shortly.</p>';
    }

    console.error("FU products load failed:", error);
    return;
  }

  products = data || [];
  renderProducts();
}

/* INITIALIZE */

function init() {
  ensureStyles();
  ensureModal();
  ensureFilterBar();
  renderBag();

  const checkout = document.querySelector(
    ".cart-footer .gold-button"
  );

  if (checkout) {
    checkout.textContent = "PROCEED TO CHECKOUT";
    checkout.onclick = openCheckout;
  }

  loadProducts();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, {
    once: true
  });
} else {
  init();
}
