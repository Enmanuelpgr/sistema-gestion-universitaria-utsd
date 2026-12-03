import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

let estadoProf = {
  profesor: null,
  misHorarios: [],
  misAsignaturas: [],
  estudiantes: [],
  calificaciones: [],
  asistenciaActual: {}
};

export function initProfesor() {
  document.getElementById("prof-asis-materia")?.addEventListener("change", renderPaseDeLista);
  document.getElementById("prof-asis-fecha")?.addEventListener("change", renderPaseDeLista);
  document.getElementById("btn-todos-presentes")?.addEventListener("click", marcarTodosPresentes);
  document.getElementById("btn-guardar-asistencia")?.addEventListener("click", guardarAsistencia);

  document.getElementById("form-prof-nota")?.addEventListener("submit", guardarNotaDocente);
  document.getElementById("btn-prof-nota-cancelar")?.addEventListener("click", resetFormNotaDocente);
}

export async function cargarPortalProfesor(profesor, onNavigate) {
  estadoProf.profesor = profesor;
  const hoy = new Date().toISOString().slice(0, 10);
  const fechaInput = document.getElementById("prof-asis-fecha");
  if (fechaInput && !fechaInput.value) fechaInput.value = hoy;

  try {
    const [horarios, asignaturas, estudiantes, calificaciones] = await Promise.all([
      apiFetch(`${API.campus}/api/horarios`).catch(() => []),
      apiFetch(`${API.academico}/api/asignaturas`).catch(() => []),
      apiFetch(`${API.academico}/api/estudiantes`).catch(() => []),
      apiFetch(`${API.academico}/api/calificaciones`).catch(() => [])
    ]);

    const nombreCompleto = normalizar(`${profesor.nombres} ${profesor.apellidos}`);
    const misHorarios = horarios.filter(h =>
      normalizar(h.profesor).includes(normalizar(profesor.apellidos)) &&
      normalizar(h.profesor).includes(normalizar(profesor.nombres)) ||
      normalizar(h.profesor) === nombreCompleto
    );

    const codigosMios = new Set(misHorarios.map(h => h.codigo_asignatura || h.codigo));
    const misAsignaturas = asignaturas.filter(a => codigosMios.has(a.codigo));

    estadoProf.misHorarios = misHorarios;
    estadoProf.misAsignaturas = misAsignaturas;
    estadoProf.estudiantes = estudiantes.filter(e => String(e.estado || "").toUpperCase() === "ACTIVO");
    estadoProf.calificaciones = calificaciones;

    renderDashboardProfesor(onNavigate);
    poblarSelectsProfesor();
    renderPaseDeLista();
    renderNotasPublicadas();
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando portal docente: ${err.message}`, "err");
  }
}

function normalizar(str) {
  return String(str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function notaLiteral(nota) {
  const n = Number(nota || 0);
  if (n >= 90) return { lit: "A", ok: true };
  if (n >= 80) return { lit: "B", ok: true };
  if (n >= 70) return { lit: "C", ok: true };
  if (n >= 60) return { lit: "D", ok: true };
  return { lit: "F", ok: false };
}

/* ===== 1. RESUMEN DOCENTE ===== */
function renderDashboardProfesor(onNavigate) {
  const { profesor, misHorarios, misAsignaturas, estudiantes, calificaciones } = estadoProf;
  const misCodigos = new Set(misAsignaturas.map(a => a.codigo));
  const misIds = new Set(misAsignaturas.map(a => a.id_asignatura));
  const notasMias = calificaciones.filter(c => misCodigos.has(c.codigo_asignatura || c.codigo) || misIds.has(c.id_asignatura));

  document.getElementById("prof-welcome-bar").innerHTML = `
    <div>
      <span class="welcome-kicker">Portal Docente · ${escapeHtml(profesor.especialidad || "Docencia Universitaria")}</span>
      <h2>Bienvenido, Prof. ${escapeHtml(profesor.nombres)} ${escapeHtml(profesor.apellidos)} 👋</h2>
    </div>
    <div class="welcome-meta">
      <span class="tag ok">DOCENTE ACTIVO</span>
      <span class="chip-muted">${escapeHtml(profesor.correo)}</span>
    </div>`;

  document.getElementById("prof-bento-kpis").innerHTML = `
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Materias Asignadas</span><i data-lucide="book-open"></i></div>
      <div class="kpi-number">${misAsignaturas.length}</div>
      <div class="kpi-sub">Período activo 2026-C3</div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Secciones / Horarios</span><i data-lucide="calendar-clock"></i></div>
      <div class="kpi-number">${misHorarios.length}</div>
      <div class="kpi-sub">Aulas programadas</div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Estudiantes Activos</span><i data-lucide="users"></i></div>
      <div class="kpi-number">${estudiantes.length}</div>
      <div class="kpi-sub">Disponibles para evaluación</div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Notas Publicadas</span><i data-lucide="award"></i></div>
      <div class="kpi-number">${notasMias.length}</div>
      <div class="kpi-sub">En tus asignaturas</div>
    </div>`;

  const tbl = document.getElementById("prof-tabla-horarios");
  if (!misHorarios.length) {
    tbl.innerHTML = `<tbody><tr><td>No tienes secciones asignadas en el período actual.</td></tr></tbody>`;
    return;
  }

  tbl.innerHTML = `
    <thead><tr><th>Código</th><th>Asignatura</th><th>Día y Hora</th><th>Aula</th><th>Recinto</th><th>Acciones</th></tr></thead>
    <tbody>${misHorarios.map(h => `
      <tr>
        <td><strong>${escapeHtml(h.codigo_asignatura || h.codigo)}</strong></td>
        <td>${escapeHtml(h.asignatura)}</td>
        <td>${escapeHtml(h.dia)} · ${escapeHtml(String(h.hora_inicio || "").slice(0, 5))}-${escapeHtml(String(h.hora_fin || "").slice(0, 5))}</td>
        <td><span class="tag">${escapeHtml(h.codigo_aula)}</span> (${escapeHtml(h.edificio || "")})</td>
        <td>${escapeHtml(h.recinto || h.ciudad || "")}</td>
        <td class="actions-cell">
          <button class="btn btn-ghost btn-sm" data-prof-go="prof-asistencia" data-cod="${escapeHtml(h.codigo_asignatura || h.codigo)}">Lista</button>
          <button class="btn btn-primary btn-sm" data-prof-go="prof-notas" data-cod="${escapeHtml(h.codigo_asignatura || h.codigo)}">Notas</button>
        </td>
      </tr>`).join("")}
    </tbody>`;

  tbl.querySelectorAll("[data-prof-go]").forEach(btn => {
    btn.addEventListener("click", () => {
      const cod = btn.dataset.cod;
      const asig = misAsignaturas.find(a => a.codigo === cod);
      if (asig) {
        if (btn.dataset.profGo === "prof-asistencia") document.getElementById("prof-asis-materia").value = asig.id_asignatura;
        if (btn.dataset.profGo === "prof-notas") document.getElementById("prof-nota-asignatura").value = asig.id_asignatura;
      }
      onNavigate && onNavigate(btn.dataset.profGo);
    });
  });
}

function poblarSelectsProfesor() {
  const { misAsignaturas, estudiantes } = estadoProf;
  const optsAsig = misAsignaturas.length
    ? misAsignaturas.map(a => `<option value="${a.id_asignatura}">${escapeHtml(a.codigo)} - ${escapeHtml(a.nombre)}</option>`).join("")
    : `<option value="">Sin materias asignadas</option>`;

  const selAsis = document.getElementById("prof-asis-materia");
  const prevAsis = selAsis.value;
  selAsis.innerHTML = optsAsig;
  if (prevAsis && misAsignaturas.some(a => String(a.id_asignatura) === prevAsis)) selAsis.value = prevAsis;

  const selNotaAsig = document.getElementById("prof-nota-asignatura");
  const prevNotaAsig = selNotaAsig.value;
  selNotaAsig.innerHTML = `<option value="">Selecciona asignatura...</option>${optsAsig}`;
  if (prevNotaAsig && misAsignaturas.some(a => String(a.id_asignatura) === prevNotaAsig)) selNotaAsig.value = prevNotaAsig;

  document.getElementById("prof-nota-estudiante").innerHTML =
    `<option value="">Selecciona estudiante...</option>` +
    estudiantes.map(e => `<option value="${e.id_estudiante}">${escapeHtml(e.matricula)} - ${escapeHtml(e.nombres)} ${escapeHtml(e.apellidos)}</option>`).join("");
}

/* ===== 2. PASE DE LISTA (ASISTENCIA) ===== */
function claveAsistencia() {
  const idProf = estadoProf.profesor?.id_profesor || "p";
  const idAsig = document.getElementById("prof-asis-materia")?.value || "0";
  const fecha = document.getElementById("prof-asis-fecha")?.value || "hoy";
  return `sgu_asistencia_${idProf}_${idAsig}_${fecha}`;
}

function renderPaseDeLista() {
  const { estudiantes } = estadoProf;
  const tbl = document.getElementById("prof-tabla-asistencia");
  if (!tbl) return;

  estadoProf.asistenciaActual = JSON.parse(localStorage.getItem(claveAsistencia()) || "{}");

  const conteo = { P: 0, T: 0, A: 0 };
  estudiantes.forEach(e => {
    const st = estadoProf.asistenciaActual[e.id_estudiante] || "P";
    if (conteo[st] !== undefined) conteo[st]++;
  });

  document.getElementById("prof-asis-resumen").innerHTML =
    `Presentes: <strong>${conteo.P}</strong> · Tardanzas: <strong>${conteo.T}</strong> · Ausentes: <strong>${conteo.A}</strong>`;

  tbl.innerHTML = `
    <thead><tr><th>Matrícula</th><th>Estudiante</th><th>Recinto</th><th>Asistencia</th></tr></thead>
    <tbody>${estudiantes.map(e => {
      const estado = estadoProf.asistenciaActual[e.id_estudiante] || "P";
      return `
        <tr>
          <td><strong>${escapeHtml(e.matricula)}</strong></td>
          <td>${escapeHtml(e.nombres)} ${escapeHtml(e.apellidos)}</td>
          <td>${escapeHtml(e.recinto || e.nombre_recinto || "")}</td>
          <td>
            <div class="asis-pills">
              <button type="button" class="asis-btn ${estado === "P" ? "active-p" : ""}" data-est="${e.id_estudiante}" data-val="P">Presente</button>
              <button type="button" class="asis-btn ${estado === "T" ? "active-t" : ""}" data-est="${e.id_estudiante}" data-val="T">Tardanza</button>
              <button type="button" class="asis-btn ${estado === "A" ? "active-a" : ""}" data-est="${e.id_estudiante}" data-val="A">Ausente</button>
            </div>
          </td>
        </tr>`;
    }).join("")}
    </tbody>`;

  tbl.querySelectorAll(".asis-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      estadoProf.asistenciaActual[btn.dataset.est] = btn.dataset.val;
      localStorage.setItem(claveAsistencia(), JSON.stringify(estadoProf.asistenciaActual));
      renderPaseDeLista();
    });
  });
}

function marcarTodosPresentes() {
  estadoProf.estudiantes.forEach(e => { estadoProf.asistenciaActual[e.id_estudiante] = "P"; });
  localStorage.setItem(claveAsistencia(), JSON.stringify(estadoProf.asistenciaActual));
  renderPaseDeLista();
  showToast("Todos los estudiantes marcados como Presentes.");
}

function guardarAsistencia() {
  localStorage.setItem(claveAsistencia(), JSON.stringify(estadoProf.asistenciaActual));
  showToast("Pase de lista guardado correctamente para la fecha seleccionada.");
}

/* ===== 3. PUBLICAR CALIFICACIONES (SQL SERVER REAL) ===== */
function renderNotasPublicadas() {
  const { calificaciones, misAsignaturas } = estadoProf;
  const misCodigos = new Set(misAsignaturas.map(a => a.codigo));
  const misIds = new Set(misAsignaturas.map(a => a.id_asignatura));
  const lista = calificaciones.filter(c => misCodigos.has(c.codigo_asignatura || c.codigo) || misIds.has(c.id_asignatura));

  const tbl = document.getElementById("prof-tabla-notas");
  if (!lista.length) {
    tbl.innerHTML = `<tbody><tr><td>Aún no has publicado calificaciones en tus asignaturas.</td></tr></tbody>`;
    return;
  }

  tbl.innerHTML = `
    <thead><tr><th>Estudiante</th><th>Asignatura</th><th>Período</th><th>Nota</th><th>Literal</th><th>Editar</th></tr></thead>
    <tbody>${lista.map(c => {
      const lit = notaLiteral(c.nota);
      return `
        <tr>
          <td><strong>${escapeHtml(c.matricula || "")}</strong> ${escapeHtml(c.estudiante || "")}</td>
          <td>${escapeHtml(c.asignatura || c.nombre_asignatura || c.codigo || "")}</td>
          <td>${escapeHtml(c.periodo_academico)}</td>
          <td><strong>${c.nota}</strong></td>
          <td><span class="tag ${lit.ok ? "ok" : "off"}">${lit.lit}</span></td>
          <td><button class="btn-icon" data-edit-pnota="${c.id_calificacion}" title="Modificar nota"><i data-lucide="pencil"></i></button></td>
        </tr>`;
    }).join("")}
    </tbody>`;

  tbl.querySelectorAll("[data-edit-pnota]").forEach(btn => {
    btn.addEventListener("click", () => {
      const c = calificaciones.find(x => x.id_calificacion === Number(btn.dataset.editPnota));
      if (!c) return;
      document.getElementById("prof-nota-id").value = c.id_calificacion;
      if (c.id_asignatura) document.getElementById("prof-nota-asignatura").value = c.id_asignatura;
      if (c.id_estudiante) document.getElementById("prof-nota-estudiante").value = c.id_estudiante;
      document.getElementById("prof-nota-periodo").value = c.periodo_academico || "2026-C3";
      document.getElementById("prof-nota-valor").value = c.nota;
      document.getElementById("prof-nota-asignatura").disabled = true;
      document.getElementById("prof-nota-estudiante").disabled = true;
      document.getElementById("prof-nota-periodo").disabled = true;
      document.getElementById("btn-prof-nota-cancelar").classList.remove("hidden");
    });
  });
  refreshIcons();
}

function resetFormNotaDocente() {
  document.getElementById("form-prof-nota").reset();
  document.getElementById("prof-nota-id").value = "";
  document.getElementById("prof-nota-periodo").value = "2026-C3";
  document.getElementById("prof-nota-asignatura").disabled = false;
  document.getElementById("prof-nota-estudiante").disabled = false;
  document.getElementById("prof-nota-periodo").disabled = false;
  document.getElementById("btn-prof-nota-cancelar").classList.add("hidden");
}

async function guardarNotaDocente(ev) {
  ev.preventDefault();
  const id = document.getElementById("prof-nota-id").value;
  const payload = {
    id_estudiante: Number(document.getElementById("prof-nota-estudiante").value) || null,
    id_asignatura: Number(document.getElementById("prof-nota-asignatura").value) || null,
    periodo_academico: document.getElementById("prof-nota-periodo").value.trim(),
    nota: Number(document.getElementById("prof-nota-valor").value)
  };
  try {
    if (id) {
      await apiFetch(`${API.academico}/api/calificaciones/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Calificación actualizada en SQL Server.");
    } else {
      await apiFetch(`${API.academico}/api/calificaciones`, { method: "POST", body: JSON.stringify(payload) });
      showToast("Calificación publicada en SQL Server.");
    }
    resetFormNotaDocente();
    estadoProf.calificaciones = await apiFetch(`${API.academico}/api/calificaciones`);
    renderNotasPublicadas();
    renderDashboardProfesor();
  } catch (err) {
    showToast(err.message, "err");
  }
}