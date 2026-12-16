import * as THREE from "three";

/* =====================================
   FU — FASHION UNFOLDED
   COMPLETE WEBSITE JAVASCRIPT
===================================== */

const $ = (selector) => document.querySelector(selector);

const cart = [];

/* =====================================
   MOBILE NAVIGATION
===================================== */

window.toggleMenu = function () {
  $(".navigation")?.classList.toggle("open");
};

document.querySelectorAll(".navigation a").forEach(link => {
  link.addEventListener("click", () => {
    $(".navigation")?.classList.remove("open");
  });
});

/* =====================================
   SEARCH SYSTEM
===================================== */

window.toggleSearch = function () {
  const overlay = $("#search-overlay");

  if (!overlay) return;

  overlay.classList.toggle("open");

  if (overlay.classList.contains("open")) {
    setTimeout(() => $("#site-search")?.focus(), 100);
  }
};

window.searchProducts = function (value) {
  const query = value.trim().toLowerCase();

  document.querySelectorAll(".product-card").forEach(card => {
    const productText = card.textContent.toLowerCase();

    card.style.display =
      productText.includes(query) ? "" : "none";
  });
};

$("#site-search")?.addEventListener("input", event => {
  window.searchProducts(event.target.value);
});

$("#search-input")?.addEventListener("input", event => {
  window.searchProducts(event.target.value);
});

$("#search-overlay")?.addEventListener("click", event => {
  if (event.target.id === "search-overlay") {
    event.currentTarget.classList.remove("open");
  }
});

/* =====================================
   SHOPPING CART
===================================== */

window.toggleCart = function () {
  $("#cart-drawer")?.classList.toggle("open");
  $("#cart-overlay")?.classList.toggle("open");
};

window.addToCart = function (name, price) {
  const numericPrice = Number(price);

  if (!name || !Number.isFinite(numericPrice)) {
    window.showNotice("Product information unavailable.");
    return;
  }

  const existing = cart.find(item => item.name === name);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      name,
      price: numericPrice,
      quantity: 1
    });
  }

  updateCart();

  window.showNotice("Added to your bag successfully.");
};

function updateCart() {
  const count = cart.reduce(
    (sum, item) => sum + item.quantity, 0
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const countElement = $("#cart-count");
  const itemsElement = $("#cart-items");
  const totalElement = $("#cart-total");

  if (countElement) {
    countElement.textContent = count;
  }

  if (itemsElement) {
    itemsElement.replaceChildren();

    if (cart.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-cart";
      empty.textContent = "Your bag is currently empty.";
      itemsElement.appendChild(empty);
    }

    cart.forEach(item => {
      const row = document.createElement("div");
      row.className = "cart-item";

      const title = document.createElement("span");
      title.textContent =
        `${item.name} × ${item.quantity}`;

      const price = document.createElement("strong");
      price.textContent =
        `Rs. ${(item.price * item.quantity).toLocaleString("en-PK")}`;

      row.append(title, price);
      itemsElement.appendChild(row);
    });
  }

  if (totalElement) {
    totalElement.textContent =
      `Rs. ${total.toLocaleString("en-PK")}`;
  }
}

$("#cart-overlay")?.addEventListener("click", () => {
  $("#cart-drawer")?.classList.remove("open");
  $("#cart-overlay")?.classList.remove("open");
});

/* =====================================
   NOTIFICATION SYSTEM
===================================== */

window.showNotice = function (message) {
  const notice = $(".site-notice");

  if (!notice) return;

  notice.textContent = message;
  notice.classList.add("show");

  clearTimeout(notice.hideTimer);

  notice.hideTimer = setTimeout(() => {
    notice.classList.remove("show");
  }, 2800);
};

/* =====================================
   CONTACT FORM
===================================== */

window.submitContact = function (event) {
  event.preventDefault();

  window.showNotice(
    "Thank you! Contact form backend setup is pending."
  );

  event.target.reset();
};

/* =====================================
   INITIALIZE CART
===================================== */

updateCart();

console.log("FU Website Core Loaded.");
  
/* =====================================
   FU — THREE.JS 3D HERO EXPERIENCE
===================================== */

const heroContainer = document.getElementById("hero-3d");

if (heroContainer) {
  let renderer;
  let scene;
  let camera;
  let fashionGroup;
  let fabric;
  let animationFrame;
  let resizeObserver;

  try {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
      45,
      heroContainer.clientWidth /
        Math.max(heroContainer.clientHeight, 1),
      0.1,
      100
    );

    camera.position.set(0, 0, 8);

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.5)
    );

    renderer.setSize(
      heroContainer.clientWidth,
      heroContainer.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    heroContainer.appendChild(renderer.domElement);

    /* LIGHTING */

    scene.add(
      new THREE.AmbientLight(0xffffff, 1.8)
    );

    const goldLight = new THREE.PointLight(
      0xc5a36b, 35, 20
    );

    goldLight.position.set(2, 3, 5);
    scene.add(goldLight);

    const sideLight = new THREE.DirectionalLight(
      0xffffff, 2
    );

    sideLight.position.set(-4, 2, 5);
    scene.add(sideLight);

    /* FABRIC GEOMETRY */

    fashionGroup = new THREE.Group();

    const width = 3.2;
    const height = 4.5;
    const segmentsX = 50;
    const segmentsY = 60;

    const vertices = [];
    const indices = [];

    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const u = x / segmentsX;
        const v = y / segmentsY;

        const px = (u - 0.5) * width;
        const py = (0.5 - v) * height;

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

    const geometry = new THREE.BufferGeometry();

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

    /* GOLDEN FRAME */

    const frameMaterial =
      new THREE.MeshStandardMaterial({
        color: 0xc5a36b,
        metalness: 0.8,
        roughness: 0.25
      });

    const frameGeometry =
      new THREE.BoxGeometry(0.035, 4.7, 0.035);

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

    /* GOLD PARTICLES */

    const particlePositions = [];

    for (let i = 0; i < 100; i++) {
      particlePositions.push(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 4
      );
    }

    const particleGeometry =
      new THREE.BufferGeometry();

    particleGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        particlePositions, 3
      )
    );

    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: 0xc5a36b,
        size: 0.025,
        transparent: true,
        opacity: 0.7
      })
    );

    scene.add(particles);

    /* POINTER INTERACTION */

    let mouseX = 0;
    let mouseY = 0;

    heroContainer.addEventListener(
      "pointermove",
      event => {
        const rect =
          heroContainer.getBoundingClientRect();

        mouseX =
          ((event.clientX - rect.left) /
            rect.width - 0.5) * 2;

        mouseY =
          ((event.clientY - rect.top) /
            rect.height - 0.5) * 2;
      }
    );

    heroContainer.addEventListener(
      "pointerleave",
      () => {
        mouseX = 0;
        mouseY = 0;
      }
    );

    /* ANIMATION */

    const clock = new THREE.Clock();

    function animate() {
      animationFrame =
        requestAnimationFrame(animate);

      const time = clock.getElapsedTime();

      fashionGroup.rotation.y +=
        (mouseX * 0.18 + 0.2 -
          fashionGroup.rotation.y) * 0.025;

      fashionGroup.rotation.x +=
        (-mouseY * 0.08 -
          fashionGroup.rotation.x) * 0.025;

      fabric.position.y =
        Math.sin(time * 0.8) * 0.04;

      particles.rotation.y = time * 0.025;

      renderer.render(scene, camera);
    }

    animate();

    /* RESPONSIVE RESIZE */

    resizeObserver = new ResizeObserver(() => {
      const width = heroContainer.clientWidth;
      const height = heroContainer.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    });

    resizeObserver.observe(heroContainer);

    /* CLEANUP */

    window.addEventListener("pagehide", () => {
      cancelAnimationFrame(animationFrame);

      resizeObserver?.disconnect();

      geometry.dispose();
      fabric.material.dispose();
      frameGeometry.dispose();
      frameMaterial.dispose();
      particleGeometry.dispose();
      particles.material.dispose();

      renderer.dispose();
    });

    console.log("FU 3D Experience Loaded.");

  } catch (error) {
    console.error(
      "FU 3D Experience Error:", error
    );
  }
}

console.log(
  "%c FU — FASHION UNFOLDED ",
  "background:#c5a36b;color:#111;padding:10px;font-size:16px;"
);
           
