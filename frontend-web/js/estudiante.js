import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

let estadoEst = {
  matricula: null,
  perfil: null,
  notas: [],
  pagos: [],
  asignaturas: [],
  horarios: [],
  recintos: [],
  anuncios: [],
  seleccionadas: []
};

export async function cargarPortalEstudiante(matricula, onNavigate) {
  estadoEst.matricula = matricula;
  const storageKey = `sgu_seleccion_${matricula}`;
  estadoEst.seleccionadas = JSON.parse(localStorage.getItem(storageKey) || "[]");

  try {
    const [perfil, notas, pagos, asignaturas, anuncios, horarios, recintos] = await Promise.all([
      apiFetch(`${API.academico}/api/estudiantes/matricula/${encodeURIComponent(matricula)}`),
      apiFetch(`${API.academico}/api/calificaciones/matricula/${encodeURIComponent(matricula)}`),
      apiFetch(`${API.academico}/api/pagos/matricula/${encodeURIComponent(matricula)}`),
      apiFetch(`${API.academico}/api/asignaturas`),
      apiFetch(`${API.academico}/api/anuncios?soloActivos=true`).catch(() => []),
      apiFetch(`${API.campus}/api/horarios`).catch(() => []),
      apiFetch(`${API.campus}/api/recintos`).catch(() => [])
    ]);

    Object.assign(estadoEst, { perfil, notas, pagos, asignaturas, anuncios, horarios, recintos });
    poblarFiltroRecintos();
    renderDashboardBento(onNavigate);
    renderSeleccionMatriz();
    renderEstadoFinanciero();
    renderHistoricoNotas();
    refreshIcons();
  } catch (err) {
    showToast(`Error cargando portal estudiantil: ${err.message}`, "err");
  }
}

function poblarFiltroRecintos() {
  const sel = document.getElementById("filtro-sel-recinto");
  if (!sel) return;
  const actual = sel.value;
  sel.innerHTML = `<option value="">Todos los recintos</option>` +
    estadoEst.recintos.map(r => `<option value="${escapeHtml(r.nombre)}">${escapeHtml(r.nombre)}</option>`).join("");
  sel.value = actual;
}

function notaInfo(nota) {
  const n = Number(nota || 0);
  if (n >= 90) return { lit: "A", pts: 4.0, aprobada: true };
  if (n >= 80) return { lit: "B", pts: 3.0, aprobada: true };
  if (n >= 70) return { lit: "C", pts: 2.0, aprobada: true };
  if (n >= 60) return { lit: "D", pts: 1.0, aprobada: true };
  return { lit: "F", pts: 0.0, aprobada: false };
}

function calcularIndice(listaNotas) {
  if (!listaNotas.length) return 0;
  return listaNotas.reduce((acc, n) => acc + notaInfo(n.nota).pts, 0) / listaNotas.length;
}

function horariosDeAsignatura(a) {
  return estadoEst.horarios.filter(
    h => h.codigo_asignatura === a.codigo || h.codigo === a.codigo || h.id_asignatura === a.id_asignatura
  );
}

/* ===== 1. DASHBOARD APPLE BENTO ===== */
function renderDashboardBento(onNavigate) {
  const { perfil, notas, pagos, asignaturas, anuncios } = estadoEst;

  const indice = calcularIndice(notas);
  const aprobadas = notas.filter(n => notaInfo(n.nota).aprobada);
  const totalMaterias = Math.max(asignaturas.length, aprobadas.length, 1);

  const creditosAprob = aprobadas.reduce((acc, n) => {
    const a = asignaturas.find(x => x.id_asignatura === n.id_asignatura || x.codigo === n.codigo || x.codigo === n.codigo_asignatura || x.nombre === n.asignatura);
    return acc + Number(a?.creditos || 0);
  }, 0);
  const totalCredCatalogo = Math.max(
    asignaturas.reduce((acc, a) => acc + Number(a.creditos || 0), 0),
    creditosAprob,
    1
  );

  const pendiente = pagos
    .filter(p => String(p.estado || "").toUpperCase() !== "PAGADO")
    .reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const pagado = pagos
    .filter(p => String(p.estado || "").toUpperCase() === "PAGADO")
    .reduce((acc, p) => acc + Number(p.monto || 0), 0);

  document.getElementById("est-welcome-bar").innerHTML = `
    <div>
      <span class="welcome-kicker">${escapeHtml(perfil.carrera || perfil.nombre_carrera || "Programa Académico")} · ${escapeHtml(perfil.recinto || perfil.nombre_recinto || "Campus Principal")}</span>
      <h2>Hola, ${escapeHtml(perfil.nombres)}  </h2>
    </div>
    <div class="welcome-meta">
      <span class="tag ok">${escapeHtml(perfil.estado || "ACTIVO")}</span>
      <span class="chip-muted">Matrícula ${escapeHtml(perfil.matricula)}</span>
    </div>`;

  document.getElementById("est-bento-kpis").innerHTML = `
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Índice Acumulado</span><i data-lucide="gauge"></i></div>
      <div class="kpi-number">${indice.toFixed(2)} <small>/ 4.00</small></div>
      <div class="glass-progress"><span style="width:${(indice / 4) * 100}%"></span></div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Asignaturas Aprobadas</span><i data-lucide="book-check"></i></div>
      <div class="kpi-number">${aprobadas.length} <small>/ ${totalMaterias}</small></div>
      <div class="glass-progress"><span style="width:${(aprobadas.length / totalMaterias) * 100}%"></span></div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Créditos Completados</span><i data-lucide="layers"></i></div>
      <div class="kpi-number">${creditosAprob} <small>/ ${totalCredCatalogo}</small></div>
      <div class="glass-progress"><span style="width:${(creditosAprob / totalCredCatalogo) * 100}%"></span></div>
    </div>
    <div class="bento-kpi">
      <div class="kpi-top"><span class="kpi-title">Balance Pendiente</span><i data-lucide="wallet"></i></div>
      <div class="kpi-number ${pendiente > 0 ? "warn" : "ok"}">DOP ${pendiente.toFixed(2)}</div>
      <div class="kpi-sub">Pagado acumulado: DOP ${pagado.toFixed(2)}</div>
    </div>`;

  const accEl = document.getElementById("est-dashboard-accesos");
  const accesos = [
    { titulo: "Seleccionar Materias", sub: "Arma tu horario semanal", icon: "list-checks", view: "est-seleccion" },
    { titulo: "Ver Mis Notas", sub: "Histórico por período", icon: "award", view: "est-notas" },
    { titulo: "Estado Financiero", sub: "Balances y recibos", icon: "credit-card", view: "est-pagos" },
    { titulo: "Asistente UTSD IA", sub: "Consulta inteligente", icon: "sparkles", view: "asistente" }
  ];
  accEl.innerHTML = accesos.map(a => `
    <button class="bento-action" data-go="${a.view}">
      <div class="bento-action-icon"><i data-lucide="${a.icon}"></i></div>
      <div><strong>${a.titulo}</strong><span>${a.sub}</span></div>
    </button>`).join("");
  accEl.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => onNavigate && onNavigate(b.dataset.go)));

  const anuEl = document.getElementById("est-dashboard-anuncios");
  anuEl.innerHTML = anuncios.length
    ? anuncios.slice(0, 3).map(a => `
        <div class="mini-news">
          <span class="tag">${escapeHtml(a.categoria)}</span>
          <strong>${escapeHtml(a.titulo)}</strong>
          <p>${escapeHtml(a.contenido)}</p>
        </div>`).join("")
    : `<p class="kpi-sub">No hay anuncios recientes.</p>`;

  renderResumenInscritas();
}

function renderResumenInscritas() {
  const { asignaturas, seleccionadas } = estadoEst;
  const el = document.getElementById("est-dashboard-inscritas");
  if (!el) return;
  const elegidas = asignaturas.filter(a => seleccionadas.includes(a.id_asignatura));
  if (!elegidas.length) {
    el.innerHTML = `<tbody><tr><td>Aún no has seleccionado materias para este período. Usa <strong>Seleccionar Materias</strong> para inscribirte.</td></tr></tbody>`;
    return;
  }
  el.innerHTML = `
    <thead><tr><th>Código</th><th>Asignatura</th><th>Créditos</th><th>Estado</th></tr></thead>
    <tbody>${elegidas.map(a => `
      <tr>
        <td><strong>${escapeHtml(a.codigo)}</strong></td>
        <td>${escapeHtml(a.nombre)}</td>
        <td>${a.creditos}</td>
        <td><span class="tag ok">INSCRITA</span></td>
      </tr>`).join("")}
    </tbody>`;
}

/* ===== 2. SELECCIÓN DE ASIGNATURAS (10 POR RECINTO + ANTI-CHOQUE) ===== */
export function initFiltrosSeleccion() {
  document.getElementById("filtro-sel-texto")?.addEventListener("input", renderSeleccionMatriz);
  document.getElementById("filtro-sel-recinto")?.addEventListener("change", renderSeleccionMatriz);
  document.getElementById("filtro-sel-dia")?.addEventListener("change", renderSeleccionMatriz);
}

function detectarChoqueEstudiante(nuevaAsig) {
  const nuevosHorarios = horariosDeAsignatura(nuevaAsig);
  for (const idSel of estadoEst.seleccionadas) {
    if (idSel === nuevaAsig.id_asignatura) continue;
    const asigSel = estadoEst.asignaturas.find(x => x.id_asignatura === idSel);
    if (!asigSel) continue;
    for (const h1 of nuevosHorarios) {
      for (const h2 of horariosDeAsignatura(asigSel)) {
        if (normalizar(h1.dia) === normalizar(h2.dia)) {
          const ini1 = String(h1.hora_inicio || "");
          const fin1 = String(h1.hora_fin || "");
          const ini2 = String(h2.hora_inicio || "");
          const fin2 = String(h2.hora_fin || "");
          if (ini1 < fin2 && fin1 > ini2) {
            return `${asigSel.codigo} (${h2.dia} ${ini2.slice(0, 5)}-${fin2.slice(0, 5)})`;
          }
        }
      }
    }
  }
  return null;
}

function renderSeleccionMatriz() {
  const { asignaturas, seleccionadas, matricula } = estadoEst;
  const texto = normalizar(document.getElementById("filtro-sel-texto")?.value || "");
  const recintoFiltro = normalizar(document.getElementById("filtro-sel-recinto")?.value || "");
  const diaFiltro = normalizar(document.getElementById("filtro-sel-dia")?.value || "");
  const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const maxCred = 24;

  // Máximo 10 asignaturas por cada recinto (10 Santo Domingo + 10 Santiago)
  const conteoRecinto = {};
  const oferta = asignaturas.filter(a => {
    const hs = horariosDeAsignatura(a);
    if (!hs.length) return false;
    const recNombre = normalizar(hs[0].recinto || hs[0].ciudad || "general");
    conteoRecinto[recNombre] = (conteoRecinto[recNombre] || 0) + 1;
    return conteoRecinto[recNombre] <= 10;
  });

  const creditos = asignaturas
    .filter(a => seleccionadas.includes(a.id_asignatura))
    .reduce((acc, a) => acc + Number(a.creditos || 0), 0);

  const filtradas = oferta.filter(a => {
    const hs = horariosDeAsignatura(a);
    const recTxt = normalizar(`${hs[0]?.recinto || ""} ${hs[0]?.ciudad || ""}`);
    if (recintoFiltro && !recTxt.includes(recintoFiltro)) return false;
    if (texto && !normalizar(`${a.codigo} ${a.nombre} ${recTxt}`).includes(texto)) return false;
    if (diaFiltro && !hs.some(h => normalizar(h.dia) === diaFiltro)) return false;
    return true;
  });

  const resumen = document.getElementById("resumen-seleccion");
  if (resumen) {
    resumen.innerHTML = `Mostrando <strong>${filtradas.length} materias</strong> · Créditos inscritos: <strong>${creditos} / ${maxCred}</strong>`;
  }

  const tbl = document.getElementById("tabla-seleccion-matriz");
  if (!tbl) return;
  tbl.innerHTML = `
    <thead>
      <tr><th>Sel.</th><th>Asignatura</th><th>CR</th><th>Cupo</th>${dias.map(d => `<th>${d}</th>`).join("")}</tr>
    </thead>
    <tbody>${filtradas.map(a => {
      const checked = seleccionadas.includes(a.id_asignatura);
      const hs = horariosDeAsignatura(a);
      const cupo = hs[0]?.cupo ?? 25;
      const recinto = hs[0]?.recinto || hs[0]?.ciudad || "";
      const celdasDias = dias.map(dia => {
        const match = hs.find(h => normalizar(h.dia) === normalizar(dia));
        if (!match) return `<td></td>`;
        const hi = String(match.hora_inicio || "").slice(0, 5);
        const hf = String(match.hora_fin || "").slice(0, 5);
        return `<td class="celda-horario"><strong>${hi}-${hf}</strong><br/><span>Aula: ${escapeHtml(match.codigo_aula || "N/A")}</span><br/><small>Prof.: ${escapeHtml(match.profesor || "Por asignar")}</small></td>`;
      }).join("");

      return `
        <tr class="${checked ? "row-selected" : ""}">
          <td><input type="checkbox" class="chk-materia" data-mat-id="${a.id_asignatura}" ${checked ? "checked" : ""} /></td>
          <td><strong>${escapeHtml(a.codigo)}</strong><br/><span>${escapeHtml(a.nombre)}</span>${recinto ? `<br/><small style="color:var(--accent)">${escapeHtml(recinto)}</small>` : ""}</td>
          <td>${a.creditos}</td>
          <td><span class="tag ${cupo > 5 ? "ok" : "off"}">${cupo} cupos</span></td>
          ${celdasDias}
        </tr>`;
    }).join("")}
    </tbody>`;

  tbl.querySelectorAll(".chk-materia").forEach(chk => {
    chk.addEventListener("change", () => {
      const id = Number(chk.dataset.matId);
      const asig = asignaturas.find(x => x.id_asignatura === id);
      if (chk.checked) {
        if (creditos + Number(asig?.creditos || 0) > maxCred) {
          chk.checked = false;
          return showToast(`Máximo permitido: ${maxCred} créditos por período.`, "err");
        }
        const choque = detectarChoqueEstudiante(asig);
        if (choque) {
          chk.checked = false;
          return showToast(`Choque de horario con ${choque}. Elige otra sección u horario.`, "err");
        }
        estadoEst.seleccionadas.push(id);
        showToast(`Inscribiste ${asig?.codigo}.`);
      } else {
        estadoEst.seleccionadas = estadoEst.seleccionadas.filter(x => x !== id);
        showToast(`Retiraste ${asig?.codigo}.`);
      }
      localStorage.setItem(`sgu_seleccion_${matricula}`, JSON.stringify(estadoEst.seleccionadas));
      renderSeleccionMatriz();
      renderResumenInscritas();
    });
  });
}

function normalizar(str) {
  return String(str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/* ===== 3. ESTADO FINANCIERO Y PAGOS ===== */
function renderEstadoFinanciero() {
  const { pagos } = estadoEst;
  const pendientes = pagos.filter(p => String(p.estado || "").toUpperCase() !== "PAGADO");
  const realizados = pagos.filter(p => String(p.estado || "").toUpperCase() === "PAGADO");
  const totalPend = pendientes.reduce((acc, p) => acc + Number(p.monto || 0), 0);

  document.getElementById("tabla-pagos-pendientes").innerHTML = pendientes.length
    ? `<thead><tr><th>Concepto</th><th>Fecha</th><th>Método</th><th>Estado</th><th>Monto</th></tr></thead>
       <tbody>${pendientes.map(p => `
         <tr>
           <td><strong>${escapeHtml(p.concepto)}</strong></td>
           <td>${escapeHtml(String(p.fecha || "").slice(0, 10))}</td>
           <td>${escapeHtml(p.metodo || "N/A")}</td>
           <td><span class="tag off">${escapeHtml(p.estado)}</span></td>
           <td><strong>DOP ${Number(p.monto).toFixed(2)}</strong></td>
         </tr>`).join("")}
       </tbody>`
    : `<tbody><tr><td>No tienes balances pendientes en este momento 🎉</td></tr></tbody>`;

  document.getElementById("total-pendiente-banner").innerHTML =
    `TOTAL PENDIENTE: <strong>DOP ${totalPend.toFixed(2)}</strong>`;

  document.getElementById("tabla-pagos-historial").innerHTML = realizados.length
    ? `<thead><tr><th>Concepto</th><th>Fecha</th><th>Método</th><th>Estado</th><th>Monto</th></tr></thead>
       <tbody>${realizados.map(p => `
         <tr>
           <td><strong>${escapeHtml(p.concepto)}</strong></td>
           <td>${escapeHtml(String(p.fecha || "").slice(0, 10))}</td>
           <td>${escapeHtml(p.metodo || "N/A")}</td>
           <td><span class="tag ok">${escapeHtml(p.estado)}</span></td>
           <td>DOP ${Number(p.monto).toFixed(2)}</td>
         </tr>`).join("")}
       </tbody>`
    : `<tbody><tr><td>Sin pagos realizados registrados.</td></tr></tbody>`;
}

/* ===== 4. HISTÓRICO DE NOTAS AGRUPADO POR PERÍODO ===== */
function renderHistoricoNotas() {
  const { notas, asignaturas } = estadoEst;
  const cont = document.getElementById("contenedor-historico-notas");
  if (!notas.length) {
    cont.innerHTML = `<div class="glass-card"><p>No hay calificaciones registradas todavía.</p></div>`;
    return;
  }

  const porPeriodo = {};
  notas.forEach(n => {
    const per = n.periodo_academico || "Sin Período";
    if (!porPeriodo[per]) porPeriodo[per] = [];
    porPeriodo[per].push(n);
  });

  const indiceAcum = calcularIndice(notas).toFixed(2);
  cont.innerHTML = Object.keys(porPeriodo).sort().reverse().map(per => {
    const lista = porPeriodo[per];
    const indPer = calcularIndice(lista).toFixed(2);
    return `
      <article class="glass-card periodo-card">
        <div class="card-header">
          <span class="periodo-badge">${escapeHtml(per)}</span>
          <span class="chip-muted">Índice Período: <strong>${indPer}</strong> · Acumulado: <strong>${indiceAcum}</strong></span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Asignatura</th><th>CR</th><th>Nota</th><th>Literal</th></tr></thead>
            <tbody>${lista.map(n => {
              const info = notaInfo(n.nota);
              const asig = asignaturas.find(a => a.id_asignatura === n.id_asignatura || a.codigo === n.codigo || a.codigo === n.codigo_asignatura || a.nombre === n.asignatura);
              return `
                <tr>
                  <td><strong>${escapeHtml(n.codigo || n.codigo_asignatura || asig?.codigo || "")}</strong> ${escapeHtml(n.asignatura || n.nombre_asignatura || "")}</td>
                  <td>${asig?.creditos || 0}</td>
                  <td><strong>${n.nota}</strong></td>
                  <td><span class="tag ${info.aprobada ? "ok" : "off"}">${info.lit}</span></td>
                </tr>`;
            }).join("")}
            </tbody>
          </table>
        </div>
      </article>`;
  }).join("");
}