
const C = window.SWIFT_CONFIG;
let db = null;
let chosenFiles = [];

const $ = id => document.getElementById(id);

const money = n =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0
  }).format(Number(n) || 0);

function notify(s) {
  $("notice").textContent = s;
  $("notice").classList.add("show");
  setTimeout(() => $("notice").classList.remove("show"), 2600);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function setSaveButtonText(text) {
  $("saveProductBtn").textContent = text;
}

function initDb() {
  if (!window.supabase || !C.SUPABASE_URL.startsWith("http")) {
    return null;
  }

  return window.supabase.createClient(
    C.SUPABASE_URL,
    C.SUPABASE_ANON_KEY
  );
}

function logo() {
  const i = $("brandLogo");
  i.src = C.LOGO_PATH;
  i.onerror = () => i.style.display = "none";
}

function tabs() {
  document.querySelectorAll(".tab").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".tab").forEach(x =>
        x.classList.toggle("active", x === b)
      );

      $("productsTab").classList.toggle(
        "hidden",
        b.dataset.tab !== "products"
      );

      $("ordersTab").classList.toggle(
        "hidden",
        b.dataset.tab !== "orders"
      );

      if (b.dataset.tab === "orders") {
        loadOrders();
      }
    };
  });
}

async function loadProducts() {
  if (!db) {
    $("productList").textContent =
      "Configure Supabase in shared/config.js first.";
    return;
  }

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("productList").textContent = error.message;
    return;
  }

  const rows = data || [];

  $("productList").innerHTML = rows.length
    ? rows.map(p => `
      <article class="item">
        <img src="${p.image_urls?.[0] || ""}" alt="">
        <div class="item-body">
          <h3>${esc(p.name)}</h3>
          <div class="meta">
            ${esc(p.category)} · ${money(p.price)} · ${p.stock} in stock
          </div>
          <div class="item-actions">
            <button class="btn edit" data-id="${p.id}">Edit</button>
            <button class="btn secondary delete" data-id="${p.id}">
              Delete
            </button>
          </div>
        </div>
      </article>
    `).join("")
    : "<p>No products yet. Add your first product.</p>";

  document.querySelectorAll(".edit").forEach(b => {
    b.onclick = () => {
      editProduct(rows.find(p => String(p.id) === b.dataset.id));
    };
  });

  document.querySelectorAll(".delete").forEach(b => {
    b.onclick = () => deleteProduct(b.dataset.id);
  });
}

function editProduct(p) {
  if (!p) return;

  const f = $("productForm");
  f.classList.remove("hidden");

  f.elements.id.value = p.id;
  f.elements.name.value = p.name;
  f.elements.category.value = p.category;
  f.elements.price.value = p.price;
  f.elements.stock.value = p.stock;
  f.elements.description.value = p.description || "";

  chosenFiles = [];
  f.elements.photos.value = "";

  setSaveButtonText("Update product");

  $("photoPreview").innerHTML = (p.image_urls || [])
    .map(u => `<img src="${u}" alt="Existing product photo">`)
    .join("");

  f.scrollIntoView({ behavior: "smooth" });
}

async function uploadPhotos(files) {
  const urls = [];

  for (const file of files) {
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${crypto.randomUUID()}-${safe}`;

    const { error } = await db.storage
      .from("product-images")
      .upload(path, file, { upsert: false });

    if (error) throw error;

    const { data } = db.storage
      .from("product-images")
      .getPublicUrl(path);

    urls.push(data.publicUrl);
  }

  return urls;
}

async function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;

  const { data, error } = await db
    .from("products")
    .delete()
    .eq("id", id)
    .select();

  if (error) {
    return notify("Delete failed: " + error.message);
  }

  if (!data || data.length === 0) {
    return notify(
      "Product was not deleted. Check Supabase DELETE permissions."
    );
  }

  notify("Product deleted successfully");

  await loadProducts();
}

$("newProduct").onclick = () => {
  $("productForm").reset();
  $("productForm").elements.id.value = "";

  chosenFiles = [];
  $("photoPreview").innerHTML = "";

  setSaveButtonText("Save product");

  $("productForm").classList.remove("hidden");
  $("productForm").scrollIntoView({ behavior: "smooth" });
};

$("cancelEdit").onclick = () => {
  $("productForm").classList.add("hidden");
  $("productForm").reset();

  chosenFiles = [];
  $("photoPreview").innerHTML = "";

  setSaveButtonText("Save product");
};

$("productForm").elements.photos.addEventListener("change", e => {
  chosenFiles = [...e.target.files];

  $("photoPreview").innerHTML = chosenFiles
    .map(f => `
      <img src="${URL.createObjectURL(f)}" alt="Selected photo">
    `)
    .join("");
});

$("productForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!db) {
    return notify("Configure Supabase first.");
  }

  const f = e.currentTarget;
  const id = f.elements.id.value;

  const payload = {
    name: f.elements.name.value.trim(),
    category: f.elements.category.value,
    price: Number(f.elements.price.value),
    stock: Number(f.elements.stock.value),
    description: f.elements.description.value.trim(),
    updated_at: new Date().toISOString()
  };

  try {
    let old = [];

    if (id) {
      const { data, error } = await db
        .from("products")
        .select("image_urls")
        .eq("id", id)
        .single();

      if (error) throw error;

      old = data?.image_urls || [];
    }

    const uploaded = chosenFiles.length
      ? await uploadPhotos(chosenFiles)
      : [];

    payload.image_urls = [...old, ...uploaded];

    if (id) {
      const { data, error } = await db
        .from("products")
        .update(payload)
        .eq("id", id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return notify(
          "Update failed. Check Supabase UPDATE permissions."
        );
      }

      notify("Product updated successfully");

    } else {
      const { error } = await db
        .from("products")
        .insert(payload);

      if (error) throw error;

      notify("Product added successfully");
    }

    f.reset();
    f.classList.add("hidden");

    chosenFiles = [];
    $("photoPreview").innerHTML = "";

    setSaveButtonText("Save product");

    await loadProducts();

  } catch (err) {
    notify("Could not save: " + err.message);
  }
});

async function loadOrders() {
  if (!db) {
    $("ordersList").textContent = "Configure Supabase first.";
    return;
  }

  const { data, error } = await db
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("ordersList").textContent = error.message;
    return;
  }

  const rows = data || [];

  $("orderCount").textContent = rows.length;

  $("ordersList").innerHTML = rows.length
    ? `
      <div class="orders">
        ${rows.map(o => `
          <article class="order">
            <div class="order-head">
              <div>
                <h3>${esc(o.customer_name)}</h3>
                <div class="meta">
                  ${new Date(o.created_at).toLocaleString()}
                  · ${esc(o.customer_location || "Location not supplied")}
                  · ${esc(o.customer_phone || "No phone")}
                </div>
              </div>
              <strong>${money(o.total)}</strong>
            </div>

            <div class="order-items">
              ${(o.items || []).map(i => `
                <div class="order-product">
                  <img src="${i.image_url || ""}" alt="">
                  <span>
                    ${esc(i.name)} × ${i.quantity}
                    <br>${money(i.line_total)}
                  </span>
                </div>
              `).join("")}
            </div>

            <label>
              Status:
              <select data-id="${o.id}" class="status">
                <option ${o.status === "New" ? "selected" : ""}>New</option>
                <option ${o.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
                <option ${o.status === "Processing" ? "selected" : ""}>Processing</option>
                <option ${o.status === "Completed" ? "selected" : ""}>Completed</option>
                <option ${o.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
              </select>
            </label>
          </article>
        `).join("")}
      </div>
    `
    : "<p>No orders received yet.</p>";

  document.querySelectorAll(".status").forEach(s => {
    s.onchange = async () => {
      const { error } = await db
        .from("orders")
        .update({ status: s.value })
        .eq("id", s.dataset.id);

      notify(error ? error.message : "Order status updated");
    };
  });
}

$("refreshOrders").onclick = loadOrders;

logo();
tabs();

db = initDb();

loadProducts();
