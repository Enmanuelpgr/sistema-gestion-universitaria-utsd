import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

let estudiantesCache = [];
let asignaturasCache = [];
let calificacionesCache = [];

export function initAcademico() {
  document.getElementById("btn-buscar-matricula").addEventListener("click", consultarMatricula);
  document.getElementById("form-estudiante").addEventListener("submit", guardarEstudiante);
  document.getElementById("btn-est-cancelar").addEventListener("click", resetFormEstudiante);

  document.getElementById("form-asignatura").addEventListener("submit", guardarAsignatura);
  document.getElementById("btn-asig-cancelar").addEventListener("click", resetFormAsignatura);

  document.getElementById("form-calificacion").addEventListener("submit", guardarCalificacion);
  document.getElementById("btn-cal-cancelar").addEventListener("click", resetFormCalificacion);
}

export async function cargarAcademico() {
  await Promise.all([cargarCombosAcademico(), cargarEstudiantes(), cargarAsignaturas(), cargarCalificaciones()]);
}

async function cargarCombosAcademico() {
  try {
    const [carreras, recintos] = await Promise.all([
      apiFetch(`${API.academico}/api/carreras`),
      apiFetch(`${API.campus}/api/recintos`)
    ]);
    document.getElementById("est-carrera").innerHTML =
      `<option value="">Carrera...</option>` +
      carreras.map(c => `<option value="${c.id_carrera}">${escapeHtml(c.nombre)}</option>`).join("");
    document.getElementById("est-recinto").innerHTML =
      `<option value="">Recinto...</option>` +
      recintos.map(r => `<option value="${r.id_recinto}">${escapeHtml(r.nombre)}</option>`).join("");
  } catch (err) {
    showToast(`No se pudieron cargar carreras/recintos: ${err.message}`, "err");
  }
}

async function consultarMatricula() {
  const mat = document.getElementById("buscar-matricula").value.trim();
  const box = document.getElementById("resultado-matricula");
  if (!mat) return showToast("Escribe una matrícula para consultar.", "err");
  box.innerHTML = `<div class="mini-glass">Consultando microservicio académico...</div>`;
  try {
    const [est, notas, pagos] = await Promise.all([
      apiFetch(`${API.academico}/api/estudiantes/matricula/${encodeURIComponent(mat)}`),
      apiFetch(`${API.academico}/api/calificaciones/matricula/${encodeURIComponent(mat)}`),
      apiFetch(`${API.academico}/api/pagos/matricula/${encodeURIComponent(mat)}`)
    ]);

    const notasHtml = notas.length
      ? `<ul>${notas.map(n => `<li><strong>${escapeHtml(n.asignatura || n.nombre_asignatura || n.codigo)}</strong> (${escapeHtml(n.periodo_academico)}): <strong>${n.nota}</strong></li>`).join("")}</ul>`
      : `<p>Sin calificaciones registradas.</p>`;

    const pagosHtml = pagos.length
      ? `<ul>${pagos.map(p => `<li>${escapeHtml(p.concepto)} · <strong>RD$ ${p.monto}</strong> (${escapeHtml(p.estado)})</li>`).join("")}</ul>`
      : `<p>Sin pagos registrados.</p>`;

    box.innerHTML = `
      <div class="mini-glass">
        <h3>Perfil del Estudiante</h3>
        <p><strong>${escapeHtml(est.nombres)} ${escapeHtml(est.apellidos)}</strong></p>
        <p>Matrícula: ${escapeHtml(est.matricula)}</p>
        <p>Correo: ${escapeHtml(est.correo)}</p>
        <p>Carrera: ${escapeHtml(est.carrera || est.nombre_carrera || est.id_carrera)}</p>
        <p>Recinto: ${escapeHtml(est.recinto || est.nombre_recinto || est.id_recinto)}</p>
        <p>Estado: <span class="tag ${est.estado === "ACTIVO" ? "ok" : "off"}">${escapeHtml(est.estado)}</span></p>
      </div>
      <div class="mini-glass"><h3>Calificaciones (${notas.length})</h3>${notasHtml}</div>
      <div class="mini-glass"><h3>Pagos (${pagos.length})</h3>${pagosHtml}</div>
    `;
  } catch (err) {
    box.innerHTML = `<div class="mini-glass">⚠️ ${escapeHtml(err.message)}</div>`;
  }
}

/* ===== ESTUDIANTES ===== */
async function cargarEstudiantes() {
  try {
    estudiantesCache = await apiFetch(`${API.academico}/api/estudiantes`);
    const selEst = document.getElementById("cal-estudiante");
    selEst.innerHTML = `<option value="">Estudiante...</option>` +
      estudiantesCache.map(e => `<option value="${e.id_estudiante}">${escapeHtml(e.matricula)} - ${escapeHtml(e.nombres)} ${escapeHtml(e.apellidos)}</option>`).join("");

    const tbl = document.getElementById("tabla-estudiantes");
    tbl.innerHTML = `
      <thead><tr><th>Matrícula</th><th>Nombre</th><th>Correo</th><th>Carrera</th><th>Recinto</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>${estudiantesCache.map(e => `
        <tr>
          <td><strong>${escapeHtml(e.matricula)}</strong></td>
          <td>${escapeHtml(e.nombres)} ${escapeHtml(e.apellidos)}</td>
          <td>${escapeHtml(e.correo)}</td>
          <td>${escapeHtml(e.carrera || e.nombre_carrera || e.id_carrera)}</td>
          <td>${escapeHtml(e.recinto || e.nombre_recinto || e.id_recinto)}</td>
          <td><span class="tag ${e.estado === "ACTIVO" ? "ok" : "off"}">${escapeHtml(e.estado)}</span></td>
          <td class="actions-cell">
            <button class="btn-icon" data-edit-est="${e.id_estudiante}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-est="${e.id_estudiante}" title="Inactivar"><i data-lucide="trash-2"></i></button>
          </td>
        </tr>`).join("")}
      </tbody>`;
    tbl.querySelectorAll("[data-edit-est]").forEach(b => b.addEventListener("click", () => editarEstudiante(+b.dataset.editEst)));
    tbl.querySelectorAll("[data-del-est]").forEach(b => b.addEventListener("click", () => eliminarEstudiante(+b.dataset.delEst)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando estudiantes: ${err.message}`, "err");
  }
}

function editarEstudiante(id) {
  const e = estudiantesCache.find(x => x.id_estudiante === id);
  if (!e) return;
  document.getElementById("est-id").value = e.id_estudiante;
  document.getElementById("est-matricula").value = e.matricula || "";
  document.getElementById("est-matricula").disabled = true;
  document.getElementById("est-nombres").value = e.nombres || "";
  document.getElementById("est-apellidos").value = e.apellidos || "";
  document.getElementById("est-correo").value = e.correo || "";
  document.getElementById("est-fecha").value = (e.fecha_nacimiento || "").slice(0, 10);
  document.getElementById("est-fecha").disabled = true;
  if (e.id_carrera) document.getElementById("est-carrera").value = e.id_carrera;
  if (e.id_recinto) document.getElementById("est-recinto").value = e.id_recinto;
  document.getElementById("est-estado").value = e.estado || "ACTIVO";
  document.getElementById("btn-est-cancelar").classList.remove("hidden");
}

function resetFormEstudiante() {
  document.getElementById("form-estudiante").reset();
  document.getElementById("est-id").value = "";
  document.getElementById("est-matricula").disabled = false;
  document.getElementById("est-fecha").disabled = false;
  document.getElementById("btn-est-cancelar").classList.add("hidden");
}

async function guardarEstudiante(ev) {
  ev.preventDefault();
  const id = document.getElementById("est-id").value;
  const payload = {
    matricula: document.getElementById("est-matricula").value.trim(),
    nombres: document.getElementById("est-nombres").value.trim(),
    apellidos: document.getElementById("est-apellidos").value.trim(),
    correo: document.getElementById("est-correo").value.trim(),
    fecha_nacimiento: document.getElementById("est-fecha").value || null,
    id_carrera: Number(document.getElementById("est-carrera").value),
    id_recinto: Number(document.getElementById("est-recinto").value),
    estado: document.getElementById("est-estado").value
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/estudiantes/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Estudiante actualizado correctamente.");
    } else {
      await apiFetch(`${API.academico}/api/estudiantes`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Estudiante registrado correctamente.");
    }
    resetFormEstudiante();
    await cargarEstudiantes();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarEstudiante(id) {
  if (!confirm("¿Marcar este estudiante como INACTIVO?")) return;
  try {
    await apiFetch(`${API.academico}/api/estudiantes/${id}`, { method: "DELETE" });
    showToast("Estudiante marcado como INACTIVO.");
    await cargarEstudiantes();
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ===== ASIGNATURAS ===== */
async function cargarAsignaturas() {
  try {
    asignaturasCache = await apiFetch(`${API.academico}/api/asignaturas`);
    document.getElementById("cal-asignatura").innerHTML = `<option value="">Asignatura...</option>` +
      asignaturasCache.map(a => `<option value="${a.id_asignatura}">${escapeHtml(a.codigo)} - ${escapeHtml(a.nombre)}</option>`).join("");

    const tbl = document.getElementById("tabla-asignaturas");
    tbl.innerHTML = `
      <thead><tr><th>Código</th><th>Nombre</th><th>Créd.</th><th>Hrs</th><th>Acciones</th></tr></thead>
      <tbody>${asignaturasCache.map(a => `
        <tr>
          <td><strong>${escapeHtml(a.codigo)}</strong></td>
          <td>${escapeHtml(a.nombre)}</td>
          <td>${a.creditos}</td>
          <td>${a.horas_semanales}</td>
          <td class="actions-cell">
            <button class="btn-icon" data-edit-asig="${a.id_asignatura}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-asig="${a.id_asignatura}" title="Eliminar"><i data-lucide="trash-2"></i></button>
          </td>
        </tr>`).join("")}
      </tbody>`;
    tbl.querySelectorAll("[data-edit-asig]").forEach(b => b.addEventListener("click", () => editarAsignatura(+b.dataset.editAsig)));
    tbl.querySelectorAll("[data-del-asig]").forEach(b => b.addEventListener("click", () => eliminarAsignatura(+b.dataset.delAsig)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando asignaturas: ${err.message}`, "err");
  }
}

function editarAsignatura(id) {
  const a = asignaturasCache.find(x => x.id_asignatura === id);
  if (!a) return;
  document.getElementById("asig-id").value = a.id_asignatura;
  document.getElementById("asig-codigo").value = a.codigo;
  document.getElementById("asig-nombre").value = a.nombre;
  document.getElementById("asig-creditos").value = a.creditos;
  document.getElementById("asig-horas").value = a.horas_semanales;
  document.getElementById("btn-asig-cancelar").classList.remove("hidden");
}

function resetFormAsignatura() {
  document.getElementById("form-asignatura").reset();
  document.getElementById("asig-id").value = "";
  document.getElementById("btn-asig-cancelar").classList.add("hidden");
}

async function guardarAsignatura(ev) {
  ev.preventDefault();
  const id = document.getElementById("asig-id").value;
  const payload = {
    codigo: document.getElementById("asig-codigo").value.trim(),
    nombre: document.getElementById("asig-nombre").value.trim(),
    creditos: Number(document.getElementById("asig-creditos").value),
    horas_semanales: Number(document.getElementById("asig-horas").value)
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/asignaturas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Asignatura actualizada.");
    } else {
      await apiFetch(`${API.academico}/api/asignaturas`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Asignatura creada.");
    }
    resetFormAsignatura();
    await cargarAsignaturas();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarAsignatura(id) {
  if (!confirm("¿Eliminar esta asignatura?")) return;
  try {
    await apiFetch(`${API.academico}/api/asignaturas/${id}`, { method: "DELETE" });
    showToast("Asignatura eliminada.");
    await cargarAsignaturas();
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ===== CALIFICACIONES ===== */
async function cargarCalificaciones() {
  try {
    calificacionesCache = await apiFetch(`${API.academico}/api/calificaciones`);
    const tbl = document.getElementById("tabla-calificaciones");
    tbl.innerHTML = `
      <thead><tr><th>Estudiante</th><th>Asignatura</th><th>Período</th><th>Nota</th><th>Acciones</th></tr></thead>
      <tbody>${calificacionesCache.map(c => `
        <tr>
          <td>${escapeHtml(c.matricula || c.estudiante || c.id_estudiante)}</td>
          <td>${escapeHtml(c.asignatura || c.nombre_asignatura || c.codigo || c.id_asignatura)}</td>
          <td>${escapeHtml(c.periodo_academico)}</td>
          <td><strong>${c.nota}</strong></td>
          <td class="actions-cell">
            <button class="btn-icon" data-edit-cal="${c.id_calificacion}" title="Editar nota"><i data-lucide="pencil"></i></button>
            <button class="btn-icon danger" data-del-cal="${c.id_calificacion}" title="Eliminar"><i data-lucide="trash-2"></i></button>
          </td>
        </tr>`).join("")}
      </tbody>`;
    tbl.querySelectorAll("[data-edit-cal]").forEach(b => b.addEventListener("click", () => editarCalificacion(+b.dataset.editCal)));
    tbl.querySelectorAll("[data-del-cal]").forEach(b => b.addEventListener("click", () => eliminarCalificacion(+b.dataset.delCal)));
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando calificaciones: ${err.message}`, "err");
  }
}

function editarCalificacion(id) {
  const c = calificacionesCache.find(x => x.id_calificacion === id);
  if (!c) return;
  document.getElementById("cal-id").value = c.id_calificacion;
  if (c.id_estudiante) document.getElementById("cal-estudiante").value = c.id_estudiante;
  if (c.id_asignatura) document.getElementById("cal-asignatura").value = c.id_asignatura;
  document.getElementById("cal-periodo").value = c.periodo_academico || "";
  document.getElementById("cal-nota").value = c.nota;
  document.getElementById("cal-estudiante").disabled = true;
  document.getElementById("cal-asignatura").disabled = true;
  document.getElementById("cal-periodo").disabled = true;
  document.getElementById("btn-cal-cancelar").classList.remove("hidden");
}

function resetFormCalificacion() {
  document.getElementById("form-calificacion").reset();
  document.getElementById("cal-id").value = "";
  document.getElementById("cal-periodo").value = "2026-C3";
  document.getElementById("cal-estudiante").disabled = false;
  document.getElementById("cal-asignatura").disabled = false;
  document.getElementById("cal-periodo").disabled = false;
  document.getElementById("btn-cal-cancelar").classList.add("hidden");
}

async function guardarCalificacion(ev) {
  ev.preventDefault();
  const id = document.getElementById("cal-id").value;
  const payload = {
    id_estudiante: Number(document.getElementById("cal-estudiante").value) || null,
    id_asignatura: Number(document.getElementById("cal-asignatura").value) || null,
    periodo_academico: document.getElementById("cal-periodo").value.trim(),
    nota: Number(document.getElementById("cal-nota").value)
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/calificaciones/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Nota actualizada.");
    } else {
      await apiFetch(`${API.academico}/api/calificaciones`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Calificación registrada.");
    }
    resetFormCalificacion();
    await cargarCalificaciones();
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function eliminarCalificacion(id) {
  if (!confirm("¿Eliminar esta calificación?")) return;
  try {
    await apiFetch(`${API.academico}/api/calificaciones/${id}`, { method: "DELETE" });
    showToast("Calificación eliminada.");
    await cargarCalificaciones();
  } catch (err) {
    showToast(err.message, "err");
  }
}