import {
  extractYoutubeId,
  getSettings,
  saveSettings,
  listCollection,
  createItem,
  updateItem,
  deleteItem,
  seedFirestoreIfEmpty
} from "./firebase.js";

const $ = (id) => document.getElementById(id);

let token = sessionStorage.getItem("ar_admin_token") || "";
let data = {
  settings: null,
  products: [],
  videos: [],
  tracks: [],
  gallery: [],
  bookings: [],
  orders: [],
  messages: []
};

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function logout() {
  token = "";
  sessionStorage.removeItem("ar_admin_token");
  $("adminShell").style.display = "none";
  $("loginScreen").style.display = "grid";
}

async function uploadMediaFile(file, folder) {
  const formData = new FormData();
  formData.append("file", file);
  if (folder) formData.append("folder", folder);

  const res = await fetch("/api/media/upload", {
    method: "POST",
    headers: { "X-Admin-Token": token },
    body: formData
  });

  if (res.status === 401) {
    logout();
    throw new Error("Sesión expirada. Inicia sesión de nuevo.");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || "Error al subir archivo");
  }
  return await res.json();
}

async function deleteMediaIfProxy(url) {
  if (!url || !url.startsWith("/api/media/")) return;
  const key = url.replace("/api/media/", "");
  await fetch(`/api/media/${key}`, {
    method: "DELETE",
    headers: { "X-Admin-Token": token }
  }).catch(() => {});
}

async function checkStorageStatus() {
  try {
    const res = await fetch("/api/media/status");
    const st = await res.json();
    const badge = $("storageBadge");
    if (st.configured) {
      badge.innerHTML = `<strong style="color:#34c77b;">● Backblaze B2 S3</strong><br>Bucket: ${escapeHtml(st.bucket)}`;
    } else {
      badge.innerHTML = `<strong style="color:#f2cb77;">● Modo Local (Fallback)</strong><br>Configura B2 en appsettings.json`;
    }
  } catch {
    // ignore
  }
}

async function loadAll() {
  try {
    const [settings, products, videos, tracks, gallery, bookings, orders, messages] = await Promise.all([
      getSettings(),
      listCollection("products", 100),
      listCollection("videos", 100),
      listCollection("tracks", 100),
      listCollection("gallery", 100),
      listCollection("bookings", 100),
      listCollection("orders", 100),
      listCollection("messages", 100)
    ]);
    data = { settings, products, videos, tracks, gallery, bookings, orders, messages };
    renderAll();
  } catch (err) {
    console.error(err);
    showToast("Error leyendo Firestore. Verifica que Firestore esté habilitado en tu proyecto Firebase.");
  }
}

function renderAll() {
  $("cntProducts").textContent = data.products.length;
  $("cntVideos").textContent = data.videos.length;
  $("cntTracks").textContent = data.tracks.length;
  $("cntGallery").textContent = data.gallery.length;
  $("cntBookings").textContent = data.bookings.length;
  $("cntOrders").textContent = data.orders.length;
  $("cntMessages").textContent = data.messages.length;

  renderProducts();
  renderVideos();
  renderTracks();
  renderGallery();
  renderBookings();
  renderOrders();
  renderMessages();
  fillSettingsForm();
}

function renderProducts() {
  const el = $("adminProductsList");
  if (!data.products.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">No hay productos en Firestore todavía.</p>';
    return;
  }
  el.innerHTML = data.products.map(p => `
    <div class="admin-item">
      <div class="admin-item-left">
        <img class="admin-item-thumb" src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}" />
        <div class="admin-item-meta">
          <strong>${escapeHtml(p.name)} — $${Number(p.price).toFixed(2)}</strong>
          <span>${escapeHtml(p.category)} · Tallas: ${(p.sizes || []).join(", ")} ${p.badge ? "· " + escapeHtml(p.badge) : ""}</span>
        </div>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-danger btn-sm" data-del-prod="${escapeHtml(p.id)}" data-img="${escapeHtml(p.imageUrl)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-del-prod]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("products", btn.dataset.delProd);
      await deleteMediaIfProxy(btn.dataset.img);
      showToast("Producto eliminado");
      loadAll();
    });
  });
}

function renderVideos() {
  const el = $("adminVideosList");
  if (!data.videos.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">No hay videos todavía.</p>';
    return;
  }
  el.innerHTML = data.videos.map(v => {
    const thumb = v.type === "b2"
      ? "/assets/gallery-live.jpg"
      : `https://img.youtube.com/vi/${encodeURIComponent(v.youtubeId)}/hqdefault.jpg`;
    return `
      <div class="admin-item">
        <div class="admin-item-left">
          <img class="admin-item-thumb wide" src="${escapeHtml(thumb)}" alt="${escapeHtml(v.title)}" />
          <div class="admin-item-meta">
            <strong>${escapeHtml(v.title)} ${v.featured ? "★ Principal" : ""}</strong>
            <span>${escapeHtml(v.category)} · ${v.type === "b2" ? "Backblaze B2 Video" : escapeHtml(v.youtubeUrl)}</span>
          </div>
        </div>
        <div class="admin-item-actions">
          ${!v.featured ? `<button class="btn btn-outline btn-sm" data-feat-vid="${escapeHtml(v.id)}">Destacar</button>` : ""}
          <button class="btn btn-danger btn-sm" data-del-vid="${escapeHtml(v.id)}" data-b2="${escapeHtml(v.videoUrl || "")}">Eliminar</button>
        </div>
      </div>
    `;
  }).join("");

  el.querySelectorAll("[data-feat-vid]").forEach(btn => {
    btn.addEventListener("click", async () => {
      for (const v of data.videos) {
        if (v.featured && v.id !== btn.dataset.featVid) {
          await updateItem("videos", v.id, { featured: false });
        }
      }
      await updateItem("videos", btn.dataset.featVid, { featured: true });
      showToast("Video destacado actualizado");
      loadAll();
    });
  });

  el.querySelectorAll("[data-del-vid]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("videos", btn.dataset.delVid);
      await deleteMediaIfProxy(btn.dataset.b2);
      showToast("Video eliminado");
      loadAll();
    });
  });
}

function renderTracks() {
  const el = $("adminTracksList");
  if (!data.tracks.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">No hay canciones subidas todavía.</p>';
    return;
  }
  el.innerHTML = data.tracks.map(t => `
    <div class="admin-item">
      <div class="admin-item-meta" style="flex:1;">
        <strong>${escapeHtml(t.title)}</strong>
        <span>${escapeHtml(t.album || "Sencillo")}</span>
        <audio controls preload="metadata" src="${escapeHtml(t.audioUrl)}" style="margin-top:8px;max-width:380px;width:100%;height:34px;"></audio>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-danger btn-sm" data-del-track="${escapeHtml(t.id)}" data-audio="${escapeHtml(t.audioUrl)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-del-track]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("tracks", btn.dataset.delTrack);
      await deleteMediaIfProxy(btn.dataset.audio);
      showToast("Canción eliminada");
      loadAll();
    });
  });
}

function renderGallery() {
  const el = $("adminGalleryList");
  if (!data.gallery.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">No hay fotos en la galería.</p>';
    return;
  }
  el.innerHTML = data.gallery.map(g => `
    <div class="admin-item">
      <div class="admin-item-left">
        <img class="admin-item-thumb" src="${escapeHtml(g.imageUrl)}" alt="${escapeHtml(g.title)}" />
        <div class="admin-item-meta">
          <strong>${escapeHtml(g.title)}</strong>
          <span>${escapeHtml(g.category)} ${g.caption ? "· " + escapeHtml(g.caption) : ""}</span>
        </div>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-danger btn-sm" data-del-gal="${escapeHtml(g.id)}" data-img="${escapeHtml(g.imageUrl)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-del-gal]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("gallery", btn.dataset.delGal);
      await deleteMediaIfProxy(btn.dataset.img);
      showToast("Foto eliminada");
      loadAll();
    });
  });
}

function renderBookings() {
  const el = $("adminBookingsList");
  if (!data.bookings.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">Aún no hay invitaciones recibidas.</p>';
    return;
  }
  el.innerHTML = data.bookings.map(b => `
    <div class="admin-item" style="align-items:flex-start;">
      <div class="admin-item-meta" style="flex:1;">
        <strong>${escapeHtml(b.churchName)} — ${escapeHtml(b.eventType)}</strong>
        <span>Contacto: ${escapeHtml(b.contactName)} · ${escapeHtml(b.email)} · ${escapeHtml(b.phone)}</span>
        <span>Ciudad: ${escapeHtml(b.cityCountry)} · Fecha: ${escapeHtml(b.eventDate || "Por definir")} · Asistencia: ${escapeHtml(b.estimatedAttendance || "N/A")}</span>
        ${b.details ? `<span style="margin-top:6px;color:#d6d9e5;">"${escapeHtml(b.details)}"</span>` : ""}
      </div>
      <div class="admin-item-actions">
        <select class="status-select" data-bk-status="${escapeHtml(b.id)}">
          ${["Pendiente", "Respondido", "Confirmado"].map(st => `<option value="${st}" ${b.status === st ? "selected" : ""}>${st}</option>`).join("")}
        </select>
        <button class="btn btn-danger btn-sm" data-del-bk="${escapeHtml(b.id)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-bk-status]").forEach(sel => {
    sel.addEventListener("change", async () => {
      await updateItem("bookings", sel.dataset.bkStatus, { status: sel.value });
      showToast("Estado actualizado");
    });
  });

  el.querySelectorAll("[data-del-bk]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("bookings", btn.dataset.delBk);
      showToast("Invitación eliminada");
      loadAll();
    });
  });
}

function renderOrders() {
  const el = $("adminOrdersList");
  if (!data.orders.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">Aún no hay pedidos en la tienda.</p>';
    return;
  }
  el.innerHTML = data.orders.map(o => `
    <div class="admin-item" style="align-items:flex-start;">
      <div class="admin-item-meta" style="flex:1;">
        <strong>${escapeHtml(o.orderCode || o.id)} — $${Number(o.total || 0).toFixed(2)} (${escapeHtml(o.customerName)})</strong>
        <span>Tel: ${escapeHtml(o.customerPhone)} · ${escapeHtml(o.customerEmail)} · Envío: ${escapeHtml(o.shippingAddress)}</span>
        <span style="margin-top:6px;color:#d6d9e5;">
          ${(o.items || []).map(i => `${i.quantity}x ${escapeHtml(i.name)} (${escapeHtml(i.size)})`).join(" · ")}
        </span>
      </div>
      <div class="admin-item-actions">
        <select class="status-select" data-ord-status="${escapeHtml(o.id)}">
          ${["Nuevo", "Enviado", "Completado"].map(st => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
        </select>
        <button class="btn btn-danger btn-sm" data-del-ord="${escapeHtml(o.id)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-ord-status]").forEach(sel => {
    sel.addEventListener("change", async () => {
      await updateItem("orders", sel.dataset.ordStatus, { status: sel.value });
      showToast("Estado de pedido actualizado");
    });
  });

  el.querySelectorAll("[data-del-ord]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("orders", btn.dataset.delOrd);
      showToast("Pedido eliminado");
      loadAll();
    });
  });
}

function renderMessages() {
  const el = $("adminMessagesList");
  if (!data.messages.length) {
    el.innerHTML = '<p style="color:var(--text-muted);">No hay mensajes todavía.</p>';
    return;
  }
  el.innerHTML = data.messages.map(m => `
    <div class="admin-item">
      <div class="admin-item-meta" style="flex:1;">
        <strong>${escapeHtml(m.name)} (${escapeHtml(m.type)})</strong>
        <span>${escapeHtml(m.city || "Comunidad")}</span>
        <span style="margin-top:6px;color:#d6d9e5;">"${escapeHtml(m.message)}"</span>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-danger btn-sm" data-del-msg="${escapeHtml(m.id)}">Eliminar</button>
      </div>
    </div>
  `).join("");

  el.querySelectorAll("[data-del-msg]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await deleteItem("messages", btn.dataset.delMsg);
      showToast("Mensaje eliminado");
      loadAll();
    });
  });
}

function fillSettingsForm() {
  const s = data.settings;
  if (!s) return;
  $("heroPreviewImg").src = s.heroImageUrl || "/assets/hero-artist.jpg";
  $("sHeroImageUrl").value = s.heroImageUrl || "";
  $("sArtistName").value = s.artistName || "";
  $("sHeroTagline").value = s.heroTagline || "";
  $("sHeroTitle").value = s.heroTitle || "";
  $("sHeroSubtitle").value = s.heroSubtitle || "";
  $("sSpotifyUrl").value = s.spotifyUrl || "";
  $("sSpotifyEmbedUrl").value = s.spotifyEmbedUrl || "";
  $("sYoutubeUrl").value = s.youtubeChannelUrl || "";
  $("sInstagramUrl").value = s.instagramUrl || "";
  $("sFacebookUrl").value = s.facebookUrl || "";
  $("sTikTokUrl").value = s.tikTokUrl || s.tiktokUrl || "";
  $("sWhatsapp").value = s.whatsappNumber || "";
  $("sBookingEmail").value = s.bookingEmail || "";
}

/* ============ B2 S3 PROXY FILE UPLOADS ============ */
$("pFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    showToast("Subiendo foto del producto al Proxy S3...");
    const res = await uploadMediaFile(file, "products");
    $("pImageUrl").value = res.url;
    $("pPreview").src = res.url;
    showToast(`Foto subida (${res.provider})`);
  } catch (err) {
    showToast(err.message);
  }
});

$("gFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    showToast("Subiendo fotografía al Proxy S3...");
    const res = await uploadMediaFile(file, "gallery");
    $("gImageUrl").value = res.url;
    $("gPreview").src = res.url;
    showToast(`Foto subida (${res.provider})`);
  } catch (err) {
    showToast(err.message);
  }
});

$("sHeroFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    showToast("Subiendo foto del Hero al Proxy S3...");
    const res = await uploadMediaFile(file, "hero");
    $("sHeroImageUrl").value = res.url;
    $("heroPreviewImg").src = res.url;
    showToast(`Foto subida (${res.provider}). Haz clic en Guardar.`);
  } catch (err) {
    showToast(err.message);
  }
});

$("vSource").addEventListener("change", () => {
  const isB2 = $("vSource").value === "b2";
  $("vYoutubeGroup").style.display = isB2 ? "none" : "flex";
  $("vFileGroup").style.display = isB2 ? "flex" : "none";
});

$("vFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    $("vUploadStatus").textContent = "Subiendo video a Backblaze B2...";
    const res = await uploadMediaFile(file, "videos");
    $("vB2Url").value = res.url;
    $("vUploadStatus").textContent = `✓ Video subido (${res.provider})`;
    showToast("Video listo para guardar");
  } catch (err) {
    $("vUploadStatus").textContent = "";
    showToast(err.message);
  }
});

$("tFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    $("tUploadStatus").textContent = "Subiendo audio a Backblaze B2...";
    const res = await uploadMediaFile(file, "audio");
    $("tAudioUrl").value = res.url;
    $("tUploadStatus").textContent = `✓ Audio subido (${res.provider})`;
    showToast("Audio listo para publicar");
  } catch (err) {
    $("tUploadStatus").textContent = "";
    showToast(err.message);
  }
});

/* ============ FORM SUBMISSIONS (FIRESTORE) ============ */
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = $("adminPassInput").value;
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password })
  });
  if (!res.ok) {
    showToast("Contraseña incorrecta");
    return;
  }
  const d = await res.json();
  token = d.token;
  sessionStorage.setItem("ar_admin_token", token);
  $("loginScreen").style.display = "none";
  $("adminShell").style.display = "grid";
  $("adminPassInput").value = "";
  checkStorageStatus();
  loadAll();
});

$("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const sizes = $("pSizes").value.split(",").map(s => s.trim()).filter(Boolean);
  await createItem("products", {
    name: $("pName").value.trim(),
    price: parseFloat($("pPrice").value || "0"),
    category: $("pCategory").value.trim() || "Merch",
    sizes: sizes.length ? sizes : ["Única"],
    badge: $("pBadge").value.trim(),
    description: $("pDesc").value.trim(),
    imageUrl: $("pImageUrl").value || "/assets/alvaro-merch-hoodie-jesus-gracias.jpg",
    inStock: true
  });
  e.target.reset();
  $("pSizes").value = "S, M, L, XL";
  $("pImageUrl").value = "";
  showToast("¡Producto guardado en Firestore!");
  loadAll();
});

$("videoForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const source = $("vSource").value;
  let payload = {
    type: source,
    title: $("vTitle").value.trim(),
    category: $("vCategory").value,
    description: $("vDesc").value.trim(),
    featured: $("vFeatured").checked,
    youtubeUrl: "",
    youtubeId: "",
    videoUrl: ""
  };

  if (source === "youtube") {
    const ytId = extractYoutubeId($("vUrl").value);
    if (!ytId) {
      showToast("El enlace de YouTube no es válido.");
      return;
    }
    payload.youtubeId = ytId;
    payload.youtubeUrl = `https://www.youtube.com/watch?v=${ytId}`;
  } else {
    const b2Url = $("vB2Url").value;
    if (!b2Url) {
      showToast("Primero sube el archivo de video.");
      return;
    }
    payload.videoUrl = b2Url;
  }

  if (payload.featured) {
    for (const v of data.videos) {
      if (v.featured) await updateItem("videos", v.id, { featured: false });
    }
  }

  await createItem("videos", payload);
  e.target.reset();
  $("vFeatured").checked = true;
  $("vB2Url").value = "";
  $("vUploadStatus").textContent = "";
  $("vYoutubeGroup").style.display = "flex";
  $("vFileGroup").style.display = "none";
  showToast("¡Video guardado en Firestore!");
  loadAll();
});

$("trackForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const audioUrl = $("tAudioUrl").value;
  if (!audioUrl) {
    showToast("Primero selecciona y sube el archivo de audio.");
    return;
  }
  await createItem("tracks", {
    title: $("tTitle").value.trim(),
    album: $("tAlbum").value.trim() || "Sencillo",
    audioUrl
  });
  e.target.reset();
  $("tAudioUrl").value = "";
  $("tUploadStatus").textContent = "";
  showToast("¡Canción publicada!");
  loadAll();
});

$("galleryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const imageUrl = $("gImageUrl").value;
  if (!imageUrl) {
    showToast("Primero selecciona una fotografía.");
    return;
  }
  await createItem("gallery", {
    title: $("gTitle").value.trim(),
    category: $("gCategory").value,
    caption: $("gCaption").value.trim(),
    imageUrl
  });
  e.target.reset();
  $("gImageUrl").value = "";
  showToast("¡Foto guardada en Firestore!");
  loadAll();
});

$("settingsForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  await saveSettings({
    artistName: $("sArtistName").value.trim(),
    heroTagline: $("sHeroTagline").value.trim(),
    heroTitle: $("sHeroTitle").value.trim(),
    heroSubtitle: $("sHeroSubtitle").value.trim(),
    heroImageUrl: $("sHeroImageUrl").value.trim() || "/assets/hero-artist.jpg",
    spotifyUrl: $("sSpotifyUrl").value.trim(),
    spotifyEmbedUrl: $("sSpotifyEmbedUrl").value.trim(),
    youtubeChannelUrl: $("sYoutubeUrl").value.trim(),
    instagramUrl: $("sInstagramUrl").value.trim(),
    facebookUrl: $("sFacebookUrl").value.trim(),
    tikTokUrl: $("sTikTokUrl").value.trim(),
    whatsappNumber: $("sWhatsapp").value.trim(),
    bookingEmail: $("sBookingEmail").value.trim()
  });
  showToast("¡Configuración guardada en Firestore!");
  loadAll();
});

$("seedBtn").addEventListener("click", async () => {
  try {
    const seeded = await seedFirestoreIfEmpty();
    showToast(seeded ? "¡Datos iniciales cargados en Firestore!" : "Firestore ya tiene configuración guardada.");
    loadAll();
  } catch (err) {
    console.error(err);
    showToast("No se pudo escribir en Firestore. Revisa las reglas de seguridad.");
  }
});

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel-section").forEach(s => s.classList.remove("active"));
    btn.classList.add("active");
    $(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

$("logoutBtn").addEventListener("click", logout);

if (token) {
  $("loginScreen").style.display = "none";
  $("adminShell").style.display = "grid";
  checkStorageStatus();
  loadAll();
}
