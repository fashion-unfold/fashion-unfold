import * as THREE from "three";

/* =================================
   FU — FASHION UNFOLDED
   MAIN FUNCTIONALITY
================================= */

const $ = (selector) => document.querySelector(selector);

const cart = [];

/* ---------- MENU ---------- */

window.toggleMenu = function () {
  const nav = $(".navigation");
  nav?.classList.toggle("open");
};

/* ---------- SEARCH ---------- */

window.toggleSearch = function () {
  const overlay = $("#search-overlay");
  if (!overlay) return;

  overlay.classList.toggle("open");

  const input = $("#site-search");

  if (overlay.classList.contains("open")) {
    setTimeout(() => input?.focus(), 100);
  }
};

function searchProducts(value = "") {
  const query = value.trim().toLowerCase();

  document.querySelectorAll(".product-card").forEach((card) => {
    const text = card.textContent.toLowerCase();
    card.style.display = text.includes(query) ? "" : "none";
  });
}

window.searchProducts = searchProducts;

/* ---------- CART ---------- */

window.toggleCart = function () {
  $("#cart-drawer")?.classList.toggle("open");
  $("#cart-overlay")?.classList.toggle("open");
};

window.addToCart = function (name, price) {
  const numericPrice = Number(price);

  if (!name || !Number.isFinite(numericPrice) || numericPrice < 0) {
    showNotice("Product information is incomplete.");
    return;
  }

  const existing = cart.find((item) => item.name === name);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      name,
      price: numericPrice,
      quantity: 1
    });
  }

  updateCart();
  showNotice("Added to your bag.");
};

function updateCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const countElement = $("#cart-count");
  const itemsElement = $("#cart-items");
  const totalElement = $("#cart-total");

  if (countElement) countElement.textContent = count;

  if (itemsElement) {
    itemsElement.innerHTML = "";

    if (cart.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-cart";
      empty.textContent = "Your bag is currently empty.";
      itemsElement.appendChild(empty);
    } else {
      cart.forEach((item) => {
        const row = document.createElement("div");
        row.className = "cart-item";

        const title = document.createElement("span");
        title.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");
        price.textContent =
          `Rs. ${(item.price * item.quantity).toLocaleString("en-PK")}`;

        row.append(title, price);
        itemsElement.appendChild(row);
      });
    }
  }

  if (totalElement) {
    totalElement.textContent = `Rs. ${total.toLocaleString("en-PK")}`;
  }
}

/* ---------- NOTIFICATIONS ---------- */

window.showNotice = function (message) {
  const notice = $(".site-notice");
  if (!notice) return;

  notice.textContent = message;
  notice.classList.add("show");

  window.clearTimeout(notice.hideTimer);

  notice.hideTimer = window.setTimeout(() => {
    notice.classList.remove("show");
  }, 2800);
};

/* ---------- CONTACT FORM ---------- */

window.submitContact = function (event) {
  event.preventDefault();

  showNotice(
    "Thank you! Contact form submission will be connected to the backend soon."
  );

  event.target.reset();
};

/* ---------- CLOSE OVERLAYS ---------- */

$("#cart-overlay")?.addEventListener("click", () => {
  $("#cart-drawer")?.classList.remove("open");
  $("#cart-overlay")?.classList.remove("open");
});

$("#search-overlay")?.addEventListener("click", (event) => {
  if (event.target.id === "search-overlay") {
    event.currentTarget.classList.remove("open");
  }
});

/* ---------- NAVIGATION ---------- */

document.querySelectorAll(".navigation a").forEach((link) => {
  link.addEventListener("click", () => {
    $(".navigation")?.classList.remove("open");
  });
});

/* ---------- INITIALIZE ---------- */

updateCart();

console.log("FU Fashion Unfolded — Website initialized.");
   
/* =================================
   FU — THREE.JS 3D HERO EXPERIENCE
================================= */

const heroContainer = document.getElementById("hero-3d");

if (heroContainer) {
  let renderer;
  let resizeObserver;
  let animationFrame;

  let geometry;
  let particleGeometry;
  let fabric;
  let particles;
  let fashionGroup;

  try {
    const scene = new THREE.Scene();

    const width = heroContainer.clientWidth || 1;
    const height = heroContainer.clientHeight || 1;

    const camera = new THREE.PerspectiveCamera(
      45,
      width / height,
      0.1,
      100
    );

    camera.position.set(0, 0, 8);

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    heroContainer.appendChild(renderer.domElement);

    /* LIGHTING */

    scene.add(new THREE.AmbientLight(0xffffff, 2));

    const goldLight = new THREE.PointLight(
      0xc5a36b,
      30,
      20
    );

    goldLight.position.set(2, 3, 5);
    scene.add(goldLight);

    const sideLight = new THREE.DirectionalLight(
      0xffffff,
      2
    );

    sideLight.position.set(-4, 2, 5);
    scene.add(sideLight);

    /* FABRIC */

    fashionGroup = new THREE.Group();

    geometry = new THREE.BufferGeometry();

    const vertices = [];
    const indices = [];

    const fabricWidth = 3.2;
    const fabricHeight = 4.5;

    const segmentsX = 50;
    const segmentsY = 60;

    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const u = x / segmentsX;
        const v = y / segmentsY;

        const px = (u - 0.5) * fabricWidth;
        const py = (0.5 - v) * fabricHeight;

        const wave =
          Math.sin(u * Math.PI * 8 + v * 4) * 0.12;

        const fold =
          Math.cos(u * Math.PI * 14) * 0.055;

        vertices.push(px, py, wave + fold);
      }
    }

    for (let y = 0; y < segmentsY; y++) {
      for (let x = 0; x < segmentsX; x++) {
        const a = y * (segmentsX + 1) + x;
        const b = a + 1;
        const c = a + segmentsX + 1;
        const d = c + 1;

        indices.push(a, c, b, b, c, d);
      }
    }

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    fabric = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x806447,
        roughness: 0.55,
        metalness: 0.12,
        side: THREE.DoubleSide
      })
    );

    fashionGroup.add(fabric);

    /* GOLD FRAME */

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0xc5a36b,
      metalness: 0.8,
      roughness: 0.25
    });

    const frameGeometry = new THREE.BoxGeometry(
      0.035,
      4.7,
      0.035
    );

    const leftFrame = new THREE.Mesh(
      frameGeometry,
      frameMaterial
    );

    leftFrame.position.set(-1.75, 0, -0.1);

    const rightFrame = leftFrame.clone();
    rightFrame.position.x = 1.75;

    fashionGroup.add(leftFrame, rightFrame);

    fashionGroup.position.set(2.7, 0, -1);
    fashionGroup.rotation.y = -0.2;

    scene.add(fashionGroup);

    /* PARTICLES */

    const particleCount = 100;
    const particlePositions = [];

    for (let i = 0; i < particleCount; i++) {
      particlePositions.push(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 4
      );
    }

    particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        particlePositions,
        3
      )
    );

    particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: 0xc5a36b,
        size: 0.025,
        transparent: true,
        opacity: 0.7
      })
    );

    scene.add(particles);

    /* MOUSE MOVEMENT */

    let mouseX = 0;
    let mouseY = 0;

    heroContainer.addEventListener("pointermove", (event) => {
      const rect = heroContainer.getBoundingClientRect();

      mouseX =
        ((event.clientX - rect.left) / rect.width - 0.5) * 2;

      mouseY =
        ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    });

    heroContainer.addEventListener("pointerleave", () => {
      mouseX = 0;
      mouseY = 0;
    });

    /* ANIMATION */

    const clock = new THREE.Clock();

    function animate() {
      animationFrame = requestAnimationFrame(animate);

      const time = clock.getElapsedTime();

      fashionGroup.rotation.y +=
        (mouseX * 0.18 - fashionGroup.rotation.y + 0.2) * 0.025;

      fashionGroup.rotation.x +=
        (-mouseY * 0.08 - fashionGroup.rotation.x) * 0.025;

      fabric.position.y = Math.sin(time * 0.8) * 0.04;

      particles.rotation.y = time * 0.025;

      renderer.render(scene, camera);
    }

    /* RESPONSIVE RESIZE */

    resizeObserver = new ResizeObserver(() => {
      const newWidth = heroContainer.clientWidth;
      const newHeight = heroContainer.clientHeight;

      if (!newWidth || !newHeight) return;

      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();

      renderer.setSize(newWidth, newHeight);
    });

    resizeObserver.observe(heroContainer);

    if (width && height) animate();

    /* CLEANUP */

    window.addEventListener("pagehide", () => {
      cancelAnimationFrame(animationFrame);

      resizeObserver?.disconnect();

      geometry?.dispose();
      particleGeometry?.dispose();

      fabric?.material.dispose();
      particles?.material.dispose();

      fashionGroup?.traverse((object) => {
        if (object.isMesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });

      renderer?.dispose();
      renderer?.domElement.remove();
    });

    console.log("FU 3D Fashion Experience Loaded.");

  } catch (error) {
    console.error("3D experience unavailable:", error);

    renderer?.dispose();
    renderer?.domElement.remove();
  }
}

/* =================================
   FINAL INITIALIZATION
================================= */

document.addEventListener("DOMContentLoaded", () => {
  updateCart();
});

console.log(
  "%c FU — FASHION UNFOLDED ",
  "background:#c5a36b;color:#111;padding:10px;font-size:16px;"
);
                      
