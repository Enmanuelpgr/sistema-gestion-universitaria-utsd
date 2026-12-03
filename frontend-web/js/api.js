export const API = {
  academico: "http://localhost:8081",
  campus: "http://localhost:8082",
  asistente: "http://localhost:8083"
};

export async function apiFetch(url, options = {}) {
  const config = {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  };
  const res = await fetch(url, config);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { mensaje: text };
  }
  if (!res.ok) {
    const msg = data?.mensaje || data?.error || `Error HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export function showToast(mensaje, tipo = "ok") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${tipo}`;
  el.textContent = mensaje;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

export function escapeHtml(val) {
  return String(val ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

export async function checkServices() {
  await pingBadge("status-academico", `${API.academico}/api/carreras`);
  await pingBadge("status-campus", `${API.campus}/api/recintos`);
  await pingBadge("status-ia", `${API.asistente}/api/asistente/preguntar`, true);
}

async function pingBadge(elementId, url, anyHttpMeansUp = false) {
  const badge = document.getElementById(elementId);
  if (!badge) return;
  badge.classList.remove("online", "offline");
  try {
    const res = await fetch(url, { method: anyHttpMeansUp ? "OPTIONS" : "GET" });
    badge.classList.add(res.ok || anyHttpMeansUp ? "online" : "offline");
  } catch {
    badge.classList.add("offline");
  }
}