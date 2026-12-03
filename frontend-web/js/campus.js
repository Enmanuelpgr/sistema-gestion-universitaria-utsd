import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

let mapa = null;
let capaMarcadores = null;
let capaUsuario = null;
let recintosCache = [];
let aulasCache = [];

export function initCampus() {
  inicializarMapa();
  document.getElementById("filtro-recinto-mapa").addEventListener("change", () => {
    const idRec = document.getElementById("filtro-recinto-mapa").value;
    cargarAulasYHorarios(idRec);
  });
  document.getElementById("btn-mi-ubicacion").addEventListener("click", localizarUsuario);

  document.getElementById("form-recinto").addEventListener("submit", guardarRecinto);
  document.getElementById("btn-rec-cancelar").addEventListener("click", resetFormRecinto);

  document.getElementById("form-aula").addEventListener("submit", guardarAula);
  document.getElementById("btn-aul-cancelar").addEventListener("click", resetFormAula);
}

function inicializarMapa() {
  if (mapa || !window.L) return;
  mapa = L.map("mapa-campus").setView([18.95, -70.3], 8);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap"
  }).addTo(mapa);
  capaMarcadores = L.layerGroup().addTo(mapa);
  capaUsuario = L.layerGroup().addTo(mapa);
}

export function refrescarTamanoMapa() {
  if (mapa) setTimeout(() => mapa.invalidateSize(), 120);
}

export async function cargarCampus() {
  await cargarRecintos();
  const idRec = document.getElementById("filtro-recinto-mapa").value;
  await cargarAulasYHorarios(idRec);
}

/* ===== RECINTOS ===== */
async function cargarRecintos() {
  try {
    recintosCache = await apiFetch(`${API.campus}/api/recintos`);
    const opts = recintosCache.map(r => `<option value="${r.id_recinto}">${escapeHtml(r.nombre)} (${escapeHtml(r.ciudad)})</option>`).join("");
    const filtro = document.getElementById("filtro-recinto-mapa");
    const prevFiltro = filtro.value;
    filtro.innerHTML = `<option value="">Todos los recintos</option>${opts}`;
    filtro.value = prevFiltro;
    document.getElementById("aul-recinto").innerHTML = `<option value="">Recinto...</option>${opts}`;

    const tbl = document.getElementById("tabla-recintos");
    tbl.innerHTML = `
      <thead><tr><th>Nombre</th><th>Ciudad</th><th>Teléfono</th><th>Coords</th><th>Acciones</th></tr></thead>
      <tbody>${recintosCache.map(r => `
        <tr>
          <td><strong>${escapeHtml(r.nombre)}</strong></td>
          <td>${escapeHtml(r.ciudad)}</td>
          <td>${escapeHtml(r.telefono)}</td>
          <td>${Number(r.latitud).toFixed(4)}, ${Number(r.longitud).toFixed(4)}</td>
          <td class="actions-cell">
            <button class="btn-icon" data-fly-rec="${r.id_recinto}" title="Ver en mapa"><i data-lucide="map-pin"></i></button>
            <button class="btn-icon" data-edit-rec="${r.id_recinto}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-rec="${r.id_recinto}" title="Eliminar"><i data-lucide="trash-2"></i></button>
          </td>
        </tr>`).join("")}
      </tbody>`;
    tbl.querySelectorAll("[data-fly-rec]").forEach(b => b.addEventListener("click", () => enfocarRecinto(+b.dataset.flyRec)));
    tbl.querySelectorAll("[data-edit-rec]").forEach(b => b.addEventListener("click", () => editarRecinto(+b.dataset.editRec)));
    tbl.querySelectorAll("[data-del-rec]").forEach(b => b.addEventListener("click", () => eliminarRecinto(+b.dataset.delRec)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando recintos: ${err.message}`, "err");
  }
}

function enfocarRecinto(id) {
  const r = recintosCache.find(x => x.id_recinto === id);
  if (r && mapa) {
    mapa.flyTo([Number(r.latitud), Number(r.longitud)], 16, { duration: 0.8 });
    document.getElementById("mapa-campus").scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function editarRecinto(id) {
  const r = recintosCache.find(x => x.id_recinto === id);
  if (!r) return;
  document.getElementById("rec-id").value = r.id_recinto;
  document.getElementById("rec-nombre").value = r.nombre;
  document.getElementById("rec-ciudad").value = r.ciudad;
  document.getElementById("rec-direccion").value = r.direccion;
  document.getElementById("rec-telefono").value = r.telefono;
  document.getElementById("rec-lat").value = r.latitud;
  document.getElementById("rec-lng").value = r.longitud;
  document.getElementById("btn-rec-cancelar").classList.remove("hidden");
}

function resetFormRecinto() {
  document.getElementById("form-recinto").reset();
  document.getElementById("rec-id").value = "";
  document.getElementById("btn-rec-cancelar").classList.add("hidden");
}

async function guardarRecinto(ev) {
  ev.preventDefault();
  const id = document.getElementById("rec-id").value;
  const payload = {
    nombre: document.getElementById("rec-nombre").value.trim(),
    ciudad: document.getElementById("rec-ciudad").value.trim(),
    direccion: document.getElementById("rec-direccion").value.trim(),
    telefono: document.getElementById("rec-telefono").value.trim(),
    latitud: Number(document.getElementById("rec-lat").value),
    longitud: Number(document.getElementById("rec-lng").value)
  };
  try {
    if (id) {
      await apiFetch(`${API.campus}/api/recintos/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Recinto actualizado.");
    } else {
      await apiFetch(`${API.campus}/api/recintos`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Recinto creado.");
    }
    resetFormRecinto();
    await cargarCampus();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarRecinto(id) {
  if (!confirm("¿Eliminar este recinto?")) return;
  try {
    await apiFetch(`${API.campus}/api/recintos/${id}`, { method: "DELETE" });
    showToast("Recinto eliminado.");
    await cargarCampus();
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ===== AULAS, HORARIOS Y MARCADORES ===== */
async function cargarAulasYHorarios(idRecinto = "") {
  const q = idRecinto ? `?idRecinto=${idRecinto}` : "";
  try {
    const [aulas, horarios] = await Promise.all([
      apiFetch(`${API.campus}/api/aulas${q}`),
      apiFetch(`${API.campus}/api/horarios${q}`)
    ]);
    aulasCache = aulas;
    renderTablaAulas(aulas);
    renderTablaHorarios(horarios);
    dibujarMarcadores(idRecinto);
  } catch (err) {
    showToast(`Error cargando aulas/horarios: ${err.message}`, "err");
  }
}

function renderTablaAulas(aulas) {
  const tbl = document.getElementById("tabla-aulas");
  tbl.innerHTML = `
    <thead><tr><th>Código</th><th>Edificio</th><th>Piso</th><th>Cap.</th><th>Acciones</th></tr></thead>
    <tbody>${aulas.map(a => `
      <tr>
        <td><strong>${escapeHtml(a.codigo_aula)}</strong></td>
        <td>${escapeHtml(a.edificio)}</td>
        <td>${a.piso}</td>
        <td>${a.capacidad}</td>
        <td class="actions-cell">
          <button class="btn-icon" data-fly-aul="${a.id_aula}" title="Ver en mapa"><i data-lucide="map-pin"></i></button>
          <button class="btn-icon" data-edit-aul="${a.id_aula}" title="Editar"><i data-lucide="pencil"></i></button>
          <button class="btn-icon danger" data-del-aul="${a.id_aula}" title="Eliminar"><i data-lucide="trash-2"></i></button>
        </td>
      </tr>`).join("")}
    </tbody>`;
  tbl.querySelectorAll("[data-fly-aul]").forEach(b => b.addEventListener("click", () => {
    const a = aulasCache.find(x => x.id_aula === +b.dataset.flyAul);
    if (a && mapa) mapa.flyTo([Number(a.latitud), Number(a.longitud)], 18, { duration: 0.8 });
  }));
  tbl.querySelectorAll("[data-edit-aul]").forEach(b => b.addEventListener("click", () => editarAula(+b.dataset.editAul)));
  tbl.querySelectorAll("[data-del-aul]").forEach(b => b.addEventListener("click", () => eliminarAula(+b.dataset.delAul)));
  refreshIcons();
}

function renderTablaHorarios(horarios) {
  const tbl = document.getElementById("tabla-horarios");
  if (!horarios.length) {
    tbl.innerHTML = `<tbody><tr><td>No hay horarios registrados para este filtro.</td></tr></tbody>`;
    return;
  }
  tbl.innerHTML = `
    <thead><tr><th>Período</th><th>Asignatura</th><th>Profesor</th><th>Día</th><th>Hora</th><th>Aula</th><th>Recinto</th></tr></thead>
    <tbody>${horarios.map(h => `
      <tr>
        <td><span class="tag">${escapeHtml(h.periodo_academico)}</span></td>
        <td><strong>${escapeHtml(h.asignatura || h.nombre_asignatura || h.codigo)}</strong></td>
        <td>${escapeHtml(h.profesor || h.nombre_profesor || "")}</td>
        <td>${escapeHtml(h.dia)}</td>
        <td>${escapeHtml(String(h.hora_inicio || "").slice(0, 5))} - ${escapeHtml(String(h.hora_fin || "").slice(0, 5))}</td>
        <td>${escapeHtml(h.codigo_aula || h.aula || "")}</td>
        <td>${escapeHtml(h.recinto || h.nombre_recinto || "")}</td>
      </tr>`).join("")}
    </tbody>`;
}

function dibujarMarcadores(idRecintoFiltro) {
  if (!mapa || !capaMarcadores) return;
  capaMarcadores.clearLayers();
  const puntos = [];

  const recintosVisibles = idRecintoFiltro
    ? recintosCache.filter(r => String(r.id_recinto) === String(idRecintoFiltro))
    : recintosCache;

  recintosVisibles.forEach(r => {
    const pos = [Number(r.latitud), Number(r.longitud)];
    puntos.push(pos);
    L.marker(pos).bindPopup(`
      <strong ${escapeHtml(r.nombre)}</strong><br/>
      ${escapeHtml(r.direccion)} (${escapeHtml(r.ciudad)})<br/>
      Tel: ${escapeHtml(r.telefono)}
    `).addTo(capaMarcadores);
  });

  aulasCache.forEach(a => {
    const pos = [Number(a.latitud), Number(a.longitud)];
    puntos.push(pos);
    L.circleMarker(pos, {
      radius: 8, color: "#4f46e5", fillColor: "#818cf8", fillOpacity: 0.85, weight: 2
    }).bindPopup(`
      <strong>🚪 Aula ${escapeHtml(a.codigo_aula)}</strong><br/>
      Edificio: ${escapeHtml(a.edificio)} · Piso ${a.piso}<br/>
      Capacidad: ${a.capacidad} estudiantes
    `).addTo(capaMarcadores);
  });

  if (puntos.length === 1) mapa.setView(puntos[0], 16);
  else if (puntos.length > 1) mapa.fitBounds(puntos, { padding: [40, 40], maxZoom: 16 });
}

/* ===== HTML5 GEOLOCATION API ===== */
function localizarUsuario() {
  const banner = document.getElementById("info-geolocalizacion");
  if (!navigator.geolocation) {
    return showToast("Tu navegador no soporta Geolocalización HTML5.", "err");
  }
  banner.classList.remove("hidden");
  banner.textContent = "Obteniendo tu ubicación GPS...";

  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude: lat, longitude: lng } = pos.coords;
      capaUsuario.clearLayers();
      L.circleMarker([lat, lng], {
        radius: 10, color: "#15803d", fillColor: "#22c55e", fillOpacity: 0.9, weight: 3
      }).bindPopup("<strong> Tu ubicación actual</strong>").addTo(capaUsuario).openPopup();

      let cercano = null;
      let menorKm = Infinity;
      recintosCache.forEach(r => {
        const km = calcularDistanciaKm(lat, lng, Number(r.latitud), Number(r.longitud));
        if (km < menorKm) { menorKm = km; cercano = r; }
      });

      if (cercano) {
        L.polyline([[lat, lng], [Number(cercano.latitud), Number(cercano.longitud)]], {
          color: "#0071e3", weight: 3, dashArray: "6, 8"
        }).addTo(capaUsuario);
        banner.innerHTML = `📍 Ubicación detectada (${lat.toFixed(4)}, ${lng.toFixed(4)}) · Recinto más cercano: <strong>${escapeHtml(cercano.nombre)}</strong> a <strong>${menorKm.toFixed(2)} km</strong>.`;
        mapa.fitBounds([[lat, lng], [Number(cercano.latitud), Number(cercano.longitud)]], { padding: [50, 50] });
      } else {
        banner.textContent = `📍 Ubicación detectada: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        mapa.setView([lat, lng], 14);
      }
    },
    err => {
      banner.textContent = ` No se pudo obtener ubicación (${err.message}). Permite el acceso al GPS en tu navegador.`;
    }
  );
}

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function editarAula(id) {
  const a = aulasCache.find(x => x.id_aula === id);
  if (!a) return;
  document.getElementById("aul-id").value = a.id_aula;
  document.getElementById("aul-recinto").value = a.id_recinto;
  document.getElementById("aul-codigo").value = a.codigo_aula;
  document.getElementById("aul-edificio").value = a.edificio;
  document.getElementById("aul-piso").value = a.piso;
  document.getElementById("aul-capacidad").value = a.capacidad;
  document.getElementById("aul-lat").value = a.latitud;
  document.getElementById("aul-lng").value = a.longitud;
  document.getElementById("btn-aul-cancelar").classList.remove("hidden");
}

function resetFormAula() {
  document.getElementById("form-aula").reset();
  document.getElementById("aul-id").value = "";
  document.getElementById("btn-aul-cancelar").classList.add("hidden");
}

async function guardarAula(ev) {
  ev.preventDefault();
  const id = document.getElementById("aul-id").value;
  const payload = {
    id_recinto: Number(document.getElementById("aul-recinto").value),
    codigo_aula: document.getElementById("aul-codigo").value.trim(),
    edificio: document.getElementById("aul-edificio").value.trim(),
    piso: Number(document.getElementById("aul-piso").value),
    capacidad: Number(document.getElementById("aul-capacidad").value),
    latitud: Number(document.getElementById("aul-lat").value),
    longitud: Number(document.getElementById("aul-lng").value)
  };
  try {
    if (id) {
      await apiFetch(`${API.campus}/api/aulas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Aula actualizada.");
    } else {
      await apiFetch(`${API.campus}/api/aulas`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Aula creada.");
    }
    resetFormAula();
    await cargarAulasYHorarios(document.getElementById("filtro-recinto-mapa").value);
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarAula(id) {
  if (!confirm("¿Eliminar esta aula?")) return;
  try {
    await apiFetch(`${API.campus}/api/aulas/${id}`, { method: "DELETE" });
    showToast("Aula eliminada.");
    await cargarAulasYHorarios(document.getElementById("filtro-recinto-mapa").value);
  } catch (err) {
    showToast(err.message, "err");
  }
}