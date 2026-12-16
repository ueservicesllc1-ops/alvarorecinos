import {
  DEFAULT_SETTINGS,
  DEFAULT_VIDEOS,
  DEFAULT_PRODUCTS,
  DEFAULT_GALLERY,
  getSettings,
  listCollection,
  createItem
} from "./firebase.js";
import { TRANSLATIONS } from "./i18n.js";

const state = {
  lang: localStorage.getItem("ar_lang") || "es",
  settings: { ...DEFAULT_SETTINGS },
  videos: [],
  tracks: [],
  products: [],
  gallery: [],
  messages: [],
  activeVideoId: null,
  activeCategory: "__ALL__",
  cart: JSON.parse(localStorage.getItem("ar_cart") || "[]")
};

function t(key) {
  return (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang][key]) || TRANSLATIONS.es[key] || key;
}

function applyLanguage(lang) {
  state.lang = lang === "en" ? "en" : "es";
  localStorage.setItem("ar_lang", state.lang);
  document.documentElement.lang = state.lang;

  document.querySelectorAll(".lang-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === state.lang);
  });

  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-ph]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPh);
  });

  const bioMore = $("bioMoreContent");
  const bioBtnSpan = $("bioToggleBtn")?.querySelector("span");
  if (bioMore && bioBtnSpan) {
    bioBtnSpan.textContent = bioMore.classList.contains("expanded") ? t("bio_read_less") : t("bio_read_more");
  }

  renderSettings();
  renderStore();
  renderGallery();
  renderMessages();
  renderCart();
}

const $ = (id) => document.getElementById(id);

const SOCIAL_SVGS = {
  Spotify: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 1 1-.33-1.46c4.57-1.04 8.49-.6 11.66 1.33a.75.75 0 0 1 .25 1.03zm1.22-2.73a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 1 1-.54-1.8c4.37-1.32 9.8-.68 13.5 1.59a.94.94 0 0 1 .3 1.3zm.11-2.84C14.06 8.53 7.68 8.32 4 9.43a1.12 1.12 0 1 1-.65-2.15c4.23-1.28 11.27-1.03 15.72 1.61a1.12 1.12 0 1 1-1.14 1.94z"/></svg>',
  YouTube: '<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
  Instagram: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9c-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1zm0-2.2C8.7 0 8.3 0 7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.2 1.4A6.1 6.1 0 0 0 .6 4.1C.3 4.9.1 5.8.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.2 2.2.5 3 .3.8.7 1.5 1.4 2.2.7.7 1.4 1.1 2.2 1.4.8.3 1.7.5 3 .5 1.2.1 1.6.1 4.8.1s3.7 0 4.9-.1c1.3-.1 2.2-.2 3-.5.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.4 1.4-2.2.3-.8.5-1.7.5-3 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.2-2.2-.5-3-.3-.8-.7-1.5-1.4-2.2A6.1 6.1 0 0 0 19.9.6c-.8-.3-1.7-.5-3-.5C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
  Facebook: '<svg viewBox="0 0 24 24"><path d="M22.7 0H1.3C.6 0 0 .6 0 1.3v21.3C0 23.4.6 24 1.3 24H12.8v-9.3H9.7v-3.6h3.1V8.4c0-3.1 1.9-4.8 4.7-4.8 1.3 0 2.5.1 2.8.1v3.2h-1.9c-1.5 0-1.8.7-1.8 1.8v2.3h3.6l-.5 3.6h-3.1V24h6.1c.7 0 1.3-.6 1.3-1.3V1.3C24 .6 23.4 0 22.7 0z"/></svg>',
  TikTok: '<svg viewBox="0 0 24 24"><path d="M19.6 6.7A4.8 4.8 0 0 1 16 2h-3.4v13.7a2.9 2.9 0 1 1-2-2.7V9.5a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9c-.4 0-.8-.1-1.2-.2z"/></svg>'
};

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMoney(val) {
  return `$${Number(val || 0).toFixed(2)}`;
}

function formatDate(ms) {
  if (!ms) return "";
  try {
    return new Date(ms).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

function buildSocialLinks(settings) {
  const socials = [
    { name: "Spotify", url: settings.spotifyUrl },
    { name: "YouTube", url: settings.youtubeChannelUrl },
    { name: "Instagram", url: settings.instagramUrl },
    { name: "Facebook", url: settings.facebookUrl },
    { name: "TikTok", url: settings.tikTokUrl || settings.tiktokUrl }
  ].filter(s => s.url && s.url.trim().length > 0);

  return socials.map(s => `
    <a class="social-icon-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener">
      ${SOCIAL_SVGS[s.name] || ""}
      <span>${s.name}</span>
    </a>
  `).join("");
}

function toSpotifyEmbed(url) {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.includes("open.spotify.com/embed/")) return trimmed;
  if (trimmed.includes("open.spotify.com/")) {
    return trimmed.replace("open.spotify.com/", "open.spotify.com/embed/");
  }
  return "";
}

function renderSettings() {
  const s = state.settings;
  if (!s) return;

  document.title = `${s.artistName} — ${state.lang === "en" ? "Official Website" : "Sitio Oficial"}`;
  const parts = String(s.artistName || "Álvaro Recinos").trim().split(/\s+/);
  const first = escapeHtml(parts[0] || "Álvaro");
  const rest = escapeHtml(parts.slice(1).join(" "));
  const brandHtml = rest
    ? `<span class="brand-first">${first}</span> <span class="brand-last">${rest}</span>`
    : `<span class="brand-first">${first}</span>`;
  if ($("navBrandName")) $("navBrandName").innerHTML = brandHtml;
  if ($("footerBrandName")) $("footerBrandName").innerHTML = brandHtml;
  const isDefaultTagline = !s.heroTagline || s.heroTagline === DEFAULT_SETTINGS.heroTagline;
  const isDefaultSub = !s.heroSubtitle || s.heroSubtitle === DEFAULT_SETTINGS.heroSubtitle;
  $("heroTagline").textContent = isDefaultTagline ? t("hero_tagline_default") : s.heroTagline;
  if ($("heroLogoImg")) $("heroLogoImg").alt = s.heroTitle || s.artistName || "Álvaro Recinos";
  $("heroSubtitle").textContent = isDefaultSub ? t("hero_subtitle_default") : s.heroSubtitle;
  $("heroImg").src = s.heroImageUrl || "/assets/hero-artist.jpg";

  if (s.spotifyUrl) {
    $("heroSpotifyBtn").href = s.spotifyUrl;
    $("spotifyCardLink").href = s.spotifyUrl;
  }
  if (s.youtubeChannelUrl) {
    $("youtubeChannelBtn").href = s.youtubeChannelUrl;
  }

  const embedSrc = toSpotifyEmbed(s.spotifyEmbedUrl);
  if (embedSrc) {
    const embedHeight = embedSrc.includes("/track/") ? 152 : 352;
    $("spotifyEmbedContainer").innerHTML = `
      <iframe style="border-radius:12px;margin-bottom:10px;" src="${escapeHtml(embedSrc)}" width="100%" height="${embedHeight}" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
    `;
    $("spotifyFallbackText").style.display = "none";
  } else {
    $("spotifyEmbedContainer").innerHTML = "";
    $("spotifyFallbackText").style.display = "block";
  }

  const linksHtml = buildSocialLinks(s);
  $("socialRow").innerHTML = linksHtml;
  $("footerSocialRow").innerHTML = linksHtml;

  $("bookingEmailText").textContent = s.bookingEmail || "invitaciones@alvarorecinos.com";
  if (s.whatsappNumber) {
    $("bookingWhatsappText").textContent = `WhatsApp: +${String(s.whatsappNumber).replace(/\D/g, "")}`;
  }
}

function selectVideo(id) {
  const video = state.videos.find(v => v.id === id) || state.videos[0];
  if (!video) {
    $("videoFrameWrap").innerHTML = '<div style="display:grid;place-items:center;height:100%;color:#777;">Aún no hay videos cargados.</div>';
    $("activeVideoTitle").textContent = "Sin videos";
    $("activeVideoDesc").textContent = "Agrega videos de YouTube o sube videos desde /admin.";
    return;
  }

  state.activeVideoId = video.id;
  if (video.type === "b2" && video.videoUrl) {
    $("videoFrameWrap").innerHTML = `<video controls playsinline preload="metadata" src="${escapeHtml(video.videoUrl)}"></video>`;
  } else {
    $("videoFrameWrap").innerHTML = `
      <iframe
        src="https://www.youtube.com/embed/${encodeURIComponent(video.youtubeId)}?rel=0"
        title="${escapeHtml(video.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen>
      </iframe>
    `;
  }

  $("activeVideoCat").textContent = video.category || "Video Oficial";
  $("activeVideoTitle").textContent = video.title;
  $("activeVideoDesc").textContent = video.description || "";

  document.querySelectorAll(".queue-row").forEach(el => {
    el.classList.toggle("active", el.dataset.id === video.id);
  });
}

function renderVideos() {
  const list = $("videoList");
  const sorted = [...state.videos].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  state.videos = sorted;

  if (!sorted.length) {
    list.innerHTML = '<p style="color:var(--white-muted);padding:16px 0;font-size:0.9rem;">No hay videos todavía.</p>';
    selectVideo(null);
    return;
  }

  list.innerHTML = sorted.map((v, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const thumb = v.type === "b2"
      ? (v.posterUrl || "/assets/gallery-live.jpg")
      : `https://img.youtube.com/vi/${encodeURIComponent(v.youtubeId)}/hqdefault.jpg`;
    return `
      <button class="queue-row ${v.id === state.activeVideoId ? "active" : ""}" data-id="${escapeHtml(v.id)}">
        <span class="queue-num">${num}</span>
        <img class="queue-thumb" src="${escapeHtml(thumb)}" alt="${escapeHtml(v.title)}" />
        <div class="queue-info">
          <strong>${escapeHtml(v.title)}</strong>
          <span>${escapeHtml(v.category || (v.type === "b2" ? "Video" : "YouTube"))}</span>
        </div>
      </button>
    `;
  }).join("");

  list.querySelectorAll(".queue-row").forEach(btn => {
    btn.addEventListener("click", () => selectVideo(btn.dataset.id));
  });

  if (!state.activeVideoId || !sorted.some(v => v.id === state.activeVideoId)) {
    selectVideo(sorted[0].id);
  }
}

function renderTracks() {
  const box = $("audioTracksBox");
  const list = $("trackList");
  if (!state.tracks.length) {
    box.style.display = "none";
    return;
  }

  box.style.display = "block";
  list.innerHTML = state.tracks.map(t => `
    <div class="track-row">
      <div class="track-row-head">
        <strong>${escapeHtml(t.title)}</strong>
        <span>${escapeHtml(t.album || "Sencillo")}</span>
      </div>
      <audio controls preload="metadata" src="${escapeHtml(t.audioUrl)}"></audio>
    </div>
  `).join("");
}

function renderStore() {
  const categories = ["__ALL__", ...new Set(state.products.map(p => p.category).filter(Boolean))];
  $("storeFilters").innerHTML = categories.map(cat => `
    <button class="filter-tab ${cat === state.activeCategory ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat === "__ALL__" ? t("sec2_all") : cat)}</button>
  `).join("");

  $("storeFilters").querySelectorAll(".filter-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      state.activeCategory = btn.dataset.cat;
      renderStore();
    });
  });

  const filtered = state.activeCategory === "__ALL__"
    ? state.products
    : state.products.filter(p => p.category === state.activeCategory);

  if (!filtered.length) {
    $("productsGrid").innerHTML = `<p style="color:var(--ink-muted);">${t("sec2_empty")}</p>`;
    return;
  }

  $("productsGrid").innerHTML = filtered.map(p => {
    const sizes = (p.sizes && p.sizes.length) ? p.sizes : ["Única"];
    return `
      <article class="merch-item" data-pid="${escapeHtml(p.id)}">
        <div class="merch-media">
          <img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          ${p.badge ? `<span class="merch-flag">${escapeHtml(p.badge)}</span>` : ""}
        </div>
        <div class="merch-meta-top">
          <h3>${escapeHtml(p.name)}</h3>
          <span class="merch-price">${formatMoney(p.price)}</span>
        </div>
        <p class="merch-desc">${escapeHtml(p.description)}</p>
        <div class="merch-controls">
          <div class="size-row">
            ${sizes.map((sz, i) => `<button type="button" class="size-btn ${i === 0 ? "selected" : ""}" data-size="${escapeHtml(sz)}">${escapeHtml(sz)}</button>`).join("")}
          </div>
          <button type="button" class="btn btn-dark btn-sm add-cart-btn" ${p.inStock === false ? "disabled" : ""}>
            ${p.inStock === false ? t("sec2_soldout") : t("sec2_add")}
          </button>
        </div>
      </article>
    `;
  }).join("");

  $("productsGrid").querySelectorAll(".merch-item").forEach(card => {
    card.querySelectorAll(".size-btn").forEach(sb => {
      sb.addEventListener("click", () => {
        card.querySelectorAll(".size-btn").forEach(x => x.classList.remove("selected"));
        sb.classList.add("selected");
      });
    });

    card.querySelector(".add-cart-btn")?.addEventListener("click", () => {
      const pid = card.dataset.pid;
      const product = state.products.find(x => x.id === pid);
      const selectedSize = card.querySelector(".size-btn.selected")?.dataset.size || "Única";
      if (!product) return;
      addToCart(product, selectedSize);
    });
  });
}

function renderGallery() {
  if (!state.gallery.length) {
    $("galleryGrid").innerHTML = '<p style="color:var(--white-muted);">Pronto publicaremos nuevas fotografías.</p>';
    return;
  }

  $("galleryGrid").innerHTML = state.gallery.map(g => `
    <div class="lookbook-card" data-gid="${escapeHtml(g.id)}">
      <img src="${escapeHtml(g.imageUrl)}" alt="${escapeHtml(g.title)}" loading="lazy" />
      <div class="lookbook-overlay">
        <span>${escapeHtml(g.category || "Archivo")}</span>
        <h4>${escapeHtml(g.title)}</h4>
      </div>
    </div>
  `).join("");

  $("galleryGrid").querySelectorAll(".lookbook-card").forEach(card => {
    card.addEventListener("click", () => {
      const item = state.gallery.find(x => x.id === card.dataset.gid);
      if (!item) return;
      $("lightboxImg").src = item.imageUrl;
      $("lightboxTitle").textContent = item.title;
      $("lightboxCaption").textContent = item.caption || "";
      $("lightboxModal").classList.add("open");
    });
  });
}

function renderMessages() {
  if (!state.messages.length) {
    $("messagesList").innerHTML = '<p style="color:var(--white-muted);padding:24px 0;">Sé el primero en dejar un mensaje.</p>';
    return;
  }

  $("messagesList").innerHTML = state.messages.map(m => `
    <article class="msg-entry">
      <p class="msg-quote">“${escapeHtml(m.message)}”</p>
      <div class="msg-footer">
        <span>${escapeHtml(m.name)}${m.city ? " · " + escapeHtml(m.city) : ""} · ${formatDate(m.createdAtMs)}</span>
        <span>${escapeHtml(m.type || "Mensaje")}</span>
      </div>
    </article>
  `).join("");
}

/* ============ CART ============ */
function saveCart() {
  localStorage.setItem("ar_cart", JSON.stringify(state.cart));
  renderCart();
}

function addToCart(product, size) {
  const existing = state.cart.find(i => i.productId === product.id && i.size === size);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      size,
      unitPrice: Number(product.price),
      imageUrl: product.imageUrl,
      quantity: 1
    });
  }
  saveCart();
  showToast(`${t("toast_added")}: ${product.name} (${size})`);
}

function renderCart() {
  const count = state.cart.reduce((sum, i) => sum + i.quantity, 0);
  $("cartCount").textContent = count;

  if (!state.cart.length) {
    $("cartItems").innerHTML = `<p style="color:var(--ink-muted);text-align:center;padding:36px 0;">${t("cart_empty")}</p>`;
    $("cartSummary").style.display = "none";
    return;
  }

  $("cartSummary").style.display = "block";
  const total = state.cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  $("cartTotal").textContent = formatMoney(total);

  $("cartItems").innerHTML = state.cart.map((item, idx) => `
    <div class="cart-item">
      <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" />
      <div class="cart-item-meta">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${t("cart_size")}: ${escapeHtml(item.size)} · ${formatMoney(item.unitPrice)}</span>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" data-idx="${idx}" data-delta="-1">−</button>
        <span>${item.quantity}</span>
        <button class="qty-btn" data-idx="${idx}" data-delta="1">+</button>
      </div>
    </div>
  `).join("");

  $("cartItems").querySelectorAll(".qty-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      const delta = Number(btn.dataset.delta);
      state.cart[idx].quantity += delta;
      if (state.cart[idx].quantity <= 0) state.cart.splice(idx, 1);
      saveCart();
    });
  });
}

/* ============ FIRESTORE FORMS ============ */
async function handleBookingSubmit(e) {
  e.preventDefault();
  try {
    await createItem("bookings", {
      churchName: $("bkChurch").value.trim(),
      contactName: $("bkContact").value.trim(),
      email: $("bkEmail").value.trim(),
      phone: $("bkPhone").value.trim(),
      cityCountry: $("bkCity").value.trim(),
      eventDate: $("bkDate").value,
      eventType: $("bkType").value,
      estimatedAttendance: $("bkAttendance").value.trim(),
      details: $("bkDetails").value.trim(),
      status: "Pendiente"
    });
    e.target.reset();
    showToast(t("toast_booking_ok"));
  } catch (err) {
    console.error(err);
    showToast(t("toast_booking_err"));
  }
}

async function handleMessageSubmit(e) {
  e.preventDefault();
  try {
    const created = await createItem("messages", {
      name: $("msgName").value.trim(),
      city: $("msgCity").value.trim(),
      type: $("msgType").value,
      message: $("msgText").value.trim()
    });
    state.messages.unshift(created);
    renderMessages();
    e.target.reset();
    showToast(t("toast_msg_ok"));
  } catch (err) {
    console.error(err);
    showToast(t("toast_msg_err"));
  }
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();
  if (!state.cart.length) return;

  const customerName = $("ordName").value.trim();
  const customerPhone = $("ordPhone").value.trim();
  const customerEmail = $("ordEmail").value.trim();
  const shippingAddress = $("ordAddress").value.trim();
  const total = state.cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const orderCode = "ORD-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const itemsCopy = state.cart.map(i => ({
    productId: i.productId,
    name: i.name,
    size: i.size,
    quantity: i.quantity,
    unitPrice: i.unitPrice
  }));

  const rawWa = String(state.settings?.whatsappNumber || "19083811347").replace(/\D/g, "") || "19083811347";
  const linesText = itemsCopy
    .map(i => `• ${i.quantity}x ${i.name} (${i.size}) — ${formatMoney(i.unitPrice * i.quantity)}`)
    .join("\n");

  const waMessage = state.lang === "en"
    ? `Hello Álvaro! I would like to place a merch order from alvarorecinos.com:\n\n` +
      `*Order:* ${orderCode}\n` +
      `*Name:* ${customerName}\n` +
      `*Phone:* ${customerPhone}\n` +
      (customerEmail ? `*Email:* ${customerEmail}\n` : "") +
      `*Shipping Address:* ${shippingAddress}\n\n` +
      `*Items:*\n${linesText}\n\n` +
      `*Total to pay:* ${formatMoney(total)} USD\n\n` +
      `Please send me the Zelle details to complete payment and coordinate shipping. Thank you!`
    : `¡Hola Álvaro! Quiero hacer un pedido de merch desde alvarorecinos.com:\n\n` +
      `*Pedido:* ${orderCode}\n` +
      `*Nombre:* ${customerName}\n` +
      `*Teléfono:* ${customerPhone}\n` +
      (customerEmail ? `*Correo:* ${customerEmail}\n` : "") +
      `*Dirección de envío:* ${shippingAddress}\n\n` +
      `*Productos:*\n${linesText}\n\n` +
      `*Total a pagar:* ${formatMoney(total)} USD\n\n` +
      `Por favor envíame los datos de Zelle para realizar el pago y coordinar el envío. ¡Muchas gracias!`;

  const waUrl = `https://wa.me/${rawWa}?text=${encodeURIComponent(waMessage)}`;

  // Open WhatsApp immediately in user gesture to avoid mobile popup blockers
  window.open(waUrl, "_blank", "noopener");

  // Save order in Firestore in parallel for /admin records
  createItem("orders", {
    orderCode,
    customerName,
    customerPhone,
    customerEmail,
    shippingAddress,
    items: itemsCopy,
    total,
    status: "Nuevo"
  }).catch((err) => console.warn("No se pudo guardar copia del pedido en Firestore:", err));

  state.cart = [];
  saveCart();
  e.target.reset();
  $("cartBackdrop").classList.remove("open");
  showToast(`${orderCode} — ${t("toast_order_ok")}`);
}

async function init() {
  $("yearNow").textContent = new Date().getFullYear();

  window.addEventListener("scroll", () => {
    $("navbar").classList.toggle("scrolled", window.scrollY > 40);
  });

  $("mobileMenuBtn").addEventListener("click", () => {
    $("navLinks").classList.toggle("open");
  });
  $("navLinks").querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => $("navLinks").classList.remove("open"));
  });

  $("openCartBtn").addEventListener("click", () => $("cartBackdrop").classList.add("open"));
  $("closeCartBtn").addEventListener("click", () => $("cartBackdrop").classList.remove("open"));
  $("cartBackdrop").addEventListener("click", (e) => {
    if (e.target === $("cartBackdrop")) $("cartBackdrop").classList.remove("open");
  });

  $("closeLightboxBtn").addEventListener("click", () => $("lightboxModal").classList.remove("open"));
  $("lightboxModal").addEventListener("click", (e) => {
    if (e.target === $("lightboxModal")) $("lightboxModal").classList.remove("open");
  });

  $("bookingForm").addEventListener("submit", handleBookingSubmit);
  $("messageForm").addEventListener("submit", handleMessageSubmit);
  $("checkoutForm").addEventListener("submit", handleCheckoutSubmit);

  document.querySelectorAll(".lang-btn").forEach(btn => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });

  $("bioToggleBtn")?.addEventListener("click", () => {
    const more = $("bioMoreContent");
    const btn = $("bioToggleBtn");
    const span = btn.querySelector("span");
    const isExpanded = more.classList.toggle("expanded");
    btn.setAttribute("aria-expanded", String(isExpanded));
    if (span) span.textContent = isExpanded ? t("bio_read_less") : t("bio_read_more");
  });

  renderCart();

  try {
    const [settings, videos, tracks, products, gallery, messages] = await Promise.all([
      getSettings(),
      listCollection("videos", 50),
      listCollection("tracks", 50),
      listCollection("products", 100),
      listCollection("gallery", 100),
      listCollection("messages", 30)
    ]);

    state.settings = settings;
    state.videos = videos.length ? videos : DEFAULT_VIDEOS;
    state.tracks = tracks;
    state.products = products.length ? products : DEFAULT_PRODUCTS;
    state.gallery = gallery.length ? gallery : DEFAULT_GALLERY;
    state.messages = messages;
  } catch (err) {
    console.warn("Firestore aún sin datos o reglas pendientes:", err);
    state.videos = DEFAULT_VIDEOS;
    state.products = DEFAULT_PRODUCTS;
    state.gallery = DEFAULT_GALLERY;
  }

  applyLanguage(state.lang);
  renderVideos();
  renderTracks();
}

init();
