import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

let anunciosCache = [];
let procesosCache = [];

export function initInstitucional() {
  document.getElementById("toggle-anuncios-activos").addEventListener("change", cargarAnuncios);
  document.getElementById("form-anuncio").addEventListener("submit", guardarAnuncio);
  document.getElementById("btn-anu-cancelar").addEventListener("click", resetFormAnuncio);

  document.getElementById("toggle-procesos-activos").addEventListener("change", cargarProcesos);
  document.getElementById("form-proceso").addEventListener("submit", guardarProceso);
  document.getElementById("btn-pro-cancelar").addEventListener("click", resetFormProceso);
}

export async function cargarInstitucional() {
  await Promise.all([cargarRecintosAnuncio(), cargarAnuncios(), cargarProcesos()]);
}

async function cargarRecintosAnuncio() {
  try {
    const recintos = await apiFetch(`${API.campus}/api/recintos`);
    document.getElementById("anu-recinto").innerHTML =
      `<option value="">Todos los recintos</option>` +
      recintos.map(r => `<option value="${r.id_recinto}">${escapeHtml(r.nombre)}</option>`).join("");
  } catch { /* silenciado si campus no responde */ }
}

/* ===== ANUNCIOS ===== */
async function cargarAnuncios() {
  const soloActivos = document.getElementById("toggle-anuncios-activos").checked;
  try {
    anunciosCache = await apiFetch(`${API.academico}/api/anuncios?soloActivos=${soloActivos}`);
    const cont = document.getElementById("lista-anuncios");
    if (!anunciosCache.length) {
      cont.innerHTML = `<div class="item-card"><p>No hay anuncios para mostrar.</p></div>`;
      return;
    }
    cont.innerHTML = anunciosCache.map(a => `
      <div class="item-card">
        <div class="item-head">
          <div>
            <h3>${escapeHtml(a.titulo)}</h3>
            <div class="item-meta">
              <span class="tag">${escapeHtml(a.categoria)}</span>
              <span class="tag ${a.activo ? "ok" : "off"}">${a.activo ? "Activo" : "Inactivo"}</span>
              <span>${escapeHtml(a.recinto || a.nombre_recinto || "General")}</span>
            </div>
          </div>
          <div class="actions-cell">
            <button class="btn-icon" data-edit-anu="${a.id_anuncio}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-anu="${a.id_anuncio}" title="Desactivar"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
        <p>${escapeHtml(a.contenido)}</p>
      </div>
    `).join("");
    cont.querySelectorAll("[data-edit-anu]").forEach(b => b.addEventListener("click", () => editarAnuncio(+b.dataset.editAnu)));
    cont.querySelectorAll("[data-del-anu]").forEach(b => b.addEventListener("click", () => eliminarAnuncio(+b.dataset.delAnu)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando anuncios: ${err.message}`, "err");
  }
}

function editarAnuncio(id) {
  const a = anunciosCache.find(x => x.id_anuncio === id);
  if (!a) return;
  document.getElementById("anu-id").value = a.id_anuncio;
  document.getElementById("anu-titulo").value = a.titulo || "";
  document.getElementById("anu-categoria").value = a.categoria || "";
  document.getElementById("anu-recinto").value = a.id_recinto || "";
  document.getElementById("anu-activo").value = String(Boolean(a.activo));
  document.getElementById("anu-contenido").value = a.contenido || "";
  document.getElementById("btn-anu-cancelar").classList.remove("hidden");
}

function resetFormAnuncio() {
  document.getElementById("form-anuncio").reset();
  document.getElementById("anu-id").value = "";
  document.getElementById("btn-anu-cancelar").classList.add("hidden");
}

async function guardarAnuncio(ev) {
  ev.preventDefault();
  const id = document.getElementById("anu-id").value;
  const recVal = document.getElementById("anu-recinto").value;
  const payload = {
    titulo: document.getElementById("anu-titulo").value.trim(),
    categoria: document.getElementById("anu-categoria").value.trim(),
    id_recinto: recVal ? Number(recVal) : null,
    contenido: document.getElementById("anu-contenido").value.trim(),
    activo: document.getElementById("anu-activo").value === "true"
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/anuncios/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Anuncio actualizado.");
    } else {
      await apiFetch(`${API.academico}/api/anuncios`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Anuncio publicado.");
    }
    resetFormAnuncio();
    await cargarAnuncios();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarAnuncio(id) {
  if (!confirm("¿Desactivar este anuncio?")) return;
  try {
    await apiFetch(`${API.academico}/api/anuncios/${id}`, { method: "DELETE" });
    showToast("Anuncio desactivado.");
    await cargarAnuncios();
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ===== PROCESOS ===== */
async function cargarProcesos() {
  const soloActivos = document.getElementById("toggle-procesos-activos").checked;
  try {
    procesosCache = await apiFetch(`${API.academico}/api/procesos?soloActivos=${soloActivos}`);
    const cont = document.getElementById("lista-procesos");
    if (!procesosCache.length) {
      cont.innerHTML = `<div class="item-card"><p>No hay procesos para mostrar.</p></div>`;
      return;
    }
    cont.innerHTML = procesosCache.map(p => `
      <div class="item-card">
        <div class="item-head">
          <div>
            <h3>${escapeHtml(p.nombre)}</h3>
            <div class="item-meta">
              <span class="tag">${escapeHtml(p.categoria)}</span>
              <span class="tag ${p.activo ? "ok" : "off"}">${p.activo ? "Activo" : "Inactivo"}</span>
              ${p.fecha_limite ? `<span>Límite: ${escapeHtml(p.fecha_limite)}</span>` : ""}
            </div>
          </div>
          <div class="actions-cell">
            <button class="btn-icon" data-edit-pro="${p.id_proceso}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-pro="${p.id_proceso}" title="Desactivar"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
        <p>${escapeHtml(p.descripcion)}</p>
        <p><strong>Requisitos:</strong> ${escapeHtml(p.requisitos)}</p>
        <p><strong>Pasos:</strong> ${escapeHtml(p.pasos)}</p>
      </div>
    `).join("");
    cont.querySelectorAll("[data-edit-pro]").forEach(b => b.addEventListener("click", () => editarProceso(+b.dataset.editPro)));
    cont.querySelectorAll("[data-del-pro]").forEach(b => b.addEventListener("click", () => eliminarProceso(+b.dataset.delPro)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando procesos: ${err.message}`, "err");
  }
}

function editarProceso(id) {
  const p = procesosCache.find(x => x.id_proceso === id);
  if (!p) return;
  document.getElementById("pro-id").value = p.id_proceso;
  document.getElementById("pro-nombre").value = p.nombre || "";
  document.getElementById("pro-categoria").value = p.categoria || "";
  document.getElementById("pro-fecha").value = p.fecha_limite || "";
  document.getElementById("pro-activo").value = String(Boolean(p.activo));
  document.getElementById("pro-descripcion").value = p.descripcion || "";
  document.getElementById("pro-requisitos").value = p.requisitos || "";
  document.getElementById("pro-pasos").value = p.pasos || "";
  document.getElementById("btn-pro-cancelar").classList.remove("hidden");
}

function resetFormProceso() {
  document.getElementById("form-proceso").reset();
  document.getElementById("pro-id").value = "";
  document.getElementById("btn-pro-cancelar").classList.add("hidden");
}

async function guardarProceso(ev) {
  ev.preventDefault();
  const id = document.getElementById("pro-id").value;
  const payload = {
    nombre: document.getElementById("pro-nombre").value.trim(),
    categoria: document.getElementById("pro-categoria").value.trim(),
    fecha_limite: document.getElementById("pro-fecha").value.trim() || null,
    descripcion: document.getElementById("pro-descripcion").value.trim(),
    requisitos: document.getElementById("pro-requisitos").value.trim(),
    pasos: document.getElementById("pro-pasos").value.trim(),
    activo: document.getElementById("pro-activo").value === "true"
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/procesos/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Proceso actualizado.");
    } else {
      await apiFetch(`${API.academico}/api/procesos`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Proceso creado.");
    }
    resetFormProceso();
    await cargarProcesos();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarProceso(id) {
  if (!confirm("¿Desactivar este proceso?")) return;
  try {
    await apiFetch(`${API.academico}/api/procesos/${id}`, { method: "DELETE" });
    showToast("Proceso desactivado.");
    await cargarProcesos();
  } catch (err) {
    showToast(err.message, "err");
  }
}