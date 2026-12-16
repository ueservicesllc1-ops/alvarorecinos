import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-analytics.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDN7Sb0lhNx8dPuLj1txT2fSVgnJCHWe_U",
  authDomain: "alvarorecinos-ad6ee.firebaseapp.com",
  projectId: "alvarorecinos-ad6ee",
  storageBucket: "alvarorecinos-ad6ee.firebasestorage.app",
  messagingSenderId: "45077394443",
  appId: "1:45077394443:web:4d8e8a4ec8e3e90bfcc30e",
  measurementId: "G-V9CK9BK1BS"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Initialize Analytics safely (won't throw if blocked by adblockers)
isSupported().then((ok) => {
  if (ok) getAnalytics(app);
}).catch(() => {});

export const DEFAULT_SETTINGS = {
  artistName: "Álvaro Recinos",
  heroTagline: "ADORACIÓN · MÚSICA · MINISTERIO",
  heroTitle: "Álvaro Recinos",
  heroSubtitle: "Llevando un mensaje de fe, esperanza y adoración a cada iglesia y nación a través de la música.",
  heroImageUrl: "/assets/hero-artist.jpg",
  spotifyUrl: "https://open.spotify.com/artist/2EnjppDJ7h4jRGH3maXQIk?si=yFmN1fEvRSaAtvNiwyITZw",
  spotifyEmbedUrl: "",
  youtubeChannelUrl: "https://www.youtube.com/channel/UCTLhKydIqcCq4ft04wOI94w",
  instagramUrl: "https://www.instagram.com/",
  facebookUrl: "https://www.facebook.com/",
  tikTokUrl: "https://www.tiktok.com/",
  whatsappNumber: "19083811347",
  bookingEmail: "invitaciones@alvarorecinos.com"
};

export const DEFAULT_VIDEOS = [
  {
    id: "seed-vid-1",
    title: "Jesús Gracias — Álvaro Recinos",
    type: "youtube",
    youtubeUrl: "https://www.youtube.com/watch?v=lCV7blFazBc",
    youtubeId: "lCV7blFazBc",
    videoUrl: "",
    description: "Sencillo oficial de Álvaro Recinos. Escúchalo también en Spotify y plataformas digitales.",
    category: "Video Oficial",
    featured: true,
    createdAtMs: Date.now() - 86400000
  }
];

export const DEFAULT_PRODUCTS = [
  {
    id: "seed-prd-1",
    name: "Hoodie 'Jesús Gracias' — Nuevo Single",
    price: 48,
    category: "Hoodies",
    sizes: ["S", "M", "L", "XL"],
    description: "Sudadera color crema heavyweight de algodón premium, edición oficial del nuevo single 'Jesús Gracias'.",
    imageUrl: "/assets/alvaro-merch-hoodie-jesus-gracias.jpg",
    inStock: true,
    badge: "Más Vendido",
    createdAtMs: Date.now() - 86400000 * 5
  },
  {
    id: "seed-prd-2",
    name: "Camiseta 'Jesús Gracias' — Nuevo Single",
    price: 25,
    category: "Camisetas",
    sizes: ["S", "M", "L", "XL"],
    description: "Camiseta color crema de algodón peinado, edición oficial del nuevo single 'Jesús Gracias'.",
    imageUrl: "/assets/alvaro-merch-tee-jesus-gracias.jpg",
    inStock: true,
    badge: "Nuevo Single",
    createdAtMs: Date.now() - 86400000 * 4
  },
  {
    id: "seed-prd-3",
    name: "Gorra 'Jesús Gracias' Oficial",
    price: 22,
    category: "Gorras",
    sizes: ["Única"],
    description: "Gorra negra estructurada con diseño frontal 'Jesús Gracias' y emblema lateral AR Álvaro Recinos.",
    imageUrl: "/assets/alvaro-merch-cap-jesus-gracias.jpg",
    inStock: true,
    badge: "Edición Limitada",
    createdAtMs: Date.now() - 86400000 * 3
  },
  {
    id: "seed-prd-4",
    name: "Taza 'Jesús Gracias' Oficial",
    price: 16,
    category: "Accesorios",
    sizes: ["Única"],
    description: "Taza de cerámica blanca con interior y asa negra, edición especial del sencillo 'Jesús Gracias' — Álvaro Recinos.",
    imageUrl: "/assets/alvaro-merch-mug-jesus-gracias.jpg",
    inStock: true,
    badge: "Edición Especial",
    createdAtMs: Date.now() - 86400000 * 2
  },
  {
    id: "seed-prd-5",
    name: "Agenda 'Jesús Gracias' Oficial",
    price: 20,
    category: "Accesorios",
    sizes: ["Única"],
    description: "Agenda devocional de pasta dura negra con espiral metálico y cierre elástico, edición oficial 'Jesús Gracias'.",
    imageUrl: "/assets/alvaro-merch-agenda-jesus-gracias.jpg",
    inStock: true,
    badge: "Edición Especial",
    createdAtMs: Date.now() - 86400000
  }
];

export const DEFAULT_GALLERY = [
  {
    id: "seed-gal-1",
    title: "En Tu Amor Yo Soy Libre — En Vivo",
    caption: "Noche de adoración en vivo.",
    category: "En Vivo",
    imageUrl: "/assets/alvaro-gallery-1.jpg",
    createdAtMs: Date.now() - 86400000 * 6
  },
  {
    id: "seed-gal-2",
    title: "Adoración en Escenario",
    caption: "Álvaro Recinos ministrando en vivo.",
    category: "En Vivo",
    imageUrl: "/assets/alvaro-gallery-2.jpg",
    createdAtMs: Date.now() - 86400000 * 5
  },
  {
    id: "seed-gal-3",
    title: "Tiempo Acústico de Adoración",
    caption: "Momento íntimo de adoración con guitarra acústica.",
    category: "Acústico",
    imageUrl: "/assets/alvaro-gallery-3.jpg",
    createdAtMs: Date.now() - 86400000 * 4
  },
  {
    id: "seed-gal-4",
    title: "Concierto en Vivo",
    caption: "Adorando junto a la congregación.",
    category: "En Vivo",
    imageUrl: "/assets/alvaro-gallery-4.jpg",
    createdAtMs: Date.now() - 86400000 * 3
  },
  {
    id: "seed-gal-5",
    title: "Ministerio & Alabanza",
    caption: "Gozo en la presencia de Dios.",
    category: "Ministerio",
    imageUrl: "/assets/alvaro-gallery-5.jpg",
    createdAtMs: Date.now() - 86400000 * 2
  },
  {
    id: "seed-gal-6",
    title: "Noche de Adoración",
    caption: "Unidos levantando un solo clamor.",
    category: "En Vivo",
    imageUrl: "/assets/alvaro-gallery-6.jpg",
    createdAtMs: Date.now() - 86400000
  }
];

export function extractYoutubeId(input = "") {
  const trimmed = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m) return m[1];
  }
  return "";
}

export async function getSettings() {
  const snap = await getDoc(doc(db, "settings", "main"));
  if (!snap.exists()) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...snap.data() };
}

export async function saveSettings(data) {
  await setDoc(doc(db, "settings", "main"), {
    ...data,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function listCollection(colName, maxItems = 100) {
  const q = query(collection(db, colName), orderBy("createdAtMs", "desc"), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function createItem(colName, payload) {
  const docData = {
    ...payload,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp()
  };
  const ref = await addDoc(collection(db, colName), docData);
  return { id: ref.id, ...docData };
}

export async function updateItem(colName, id, payload) {
  await updateDoc(doc(db, colName, id), payload);
}

export async function deleteItem(colName, id) {
  await deleteDoc(doc(db, colName, id));
}

export async function seedFirestoreIfEmpty() {
  const settingsSnap = await getDoc(doc(db, "settings", "main"));
  if (settingsSnap.exists()) return false;

  await setDoc(doc(db, "settings", "main"), {
    ...DEFAULT_SETTINGS,
    updatedAt: serverTimestamp()
  });

  for (const v of DEFAULT_VIDEOS) {
    const { id, ...rest } = v;
    await addDoc(collection(db, "videos"), { ...rest, createdAt: serverTimestamp() });
  }
  for (const p of DEFAULT_PRODUCTS) {
    const { id, ...rest } = p;
    await addDoc(collection(db, "products"), { ...rest, createdAt: serverTimestamp() });
  }
  for (const g of DEFAULT_GALLERY) {
    const { id, ...rest } = g;
    await addDoc(collection(db, "gallery"), { ...rest, createdAt: serverTimestamp() });
  }
  await addDoc(collection(db, "messages"), {
    name: "María Fernanda G.",
    city: "Ciudad de Guatemala",
    type: "Testimonio",
    message: "Tus canciones han sido de enorme bendición para mi familia. ¡Dios siga usando tu voz!",
    createdAtMs: Date.now() - 86400000,
    createdAt: serverTimestamp()
  });

  return true;
}
