import { checkServices, refreshIcons, showToast } from "./api.js";
import { initAcademico, cargarAcademico } from "./academico.js";
import { initInstitucional, cargarInstitucional } from "./institucional.js";
import { initCampus, cargarCampus, refrescarTamanoMapa } from "./campus.js";
import { initAsistente } from "./asistente.js";
import { initAuth, getSession } from "./auth.js";
import { cargarPortalEstudiante, initFiltrosSeleccion } from "./estudiante.js";
import { initProfesor, cargarPortalProfesor } from "./profesor.js";

document.addEventListener("DOMContentLoaded", async () => {
  refreshIcons();
  initSidebarNav();
  initAcademico();
  initInstitucional();
  initCampus();
  initAsistente();
  initFiltrosSeleccion();
  initProfesor();

  document.getElementById("btn-imprimir-notas")?.addEventListener("click", () => window.print());
  document.getElementById("btn-pagar-demo")?.addEventListener("click", () => {
    showToast("Pasarela de pago demostrativa lista. En producción conecta con CardNET / Azul.");
  });

  await checkServices();
  setInterval(checkServices, 30000);

  initAuth(async session => {
    actualizarSidebarPerfil(session);
    if (session.rol === "ESTUDIANTE") {
      document.getElementById("toggle-anuncios-activos").checked = true;
      document.getElementById("toggle-procesos-activos").checked = true;
      navegarA("est-inicio");
      await Promise.all([
        cargarPortalEstudiante(session.matricula, navegarA),
        cargarInstitucional(),
        cargarCampus()
      ]);
    } else if (session.rol === "PROFESOR") {
      document.getElementById("toggle-anuncios-activos").checked = true;
      document.getElementById("toggle-procesos-activos").checked = true;
      navegarA("prof-inicio");
      await Promise.all([
        cargarPortalProfesor(session.profesor, navegarA),
        cargarInstitucional(),
        cargarCampus()
      ]);
    } else {
      document.getElementById("resultado-matricula").innerHTML = "";
      navegarA("academico");
      await Promise.all([cargarAcademico(), cargarInstitucional(), cargarCampus()]);
    }
  });
});

function actualizarSidebarPerfil(session) {
  const avatar = document.getElementById("sidebar-avatar");
  const nombre = document.getElementById("sidebar-nombre");
  const sub = document.getElementById("sidebar-subtitulo");
  const rec = document.getElementById("sidebar-recinto");

  if (session.rol === "ESTUDIANTE") {
    const partes = (session.nombre || "ES").trim().split(/\s+/);
    avatar.textContent = ((partes[0]?.[0] || "") + (partes[1]?.[0] || "")).toUpperCase() || "ES";
    nombre.textContent = session.nombre;
    sub.textContent = session.matricula;
    rec.textContent = session.estudiante?.recinto || session.estudiante?.nombre_recinto || "Estudiante Activo";
  } else if (session.rol === "PROFESOR") {
    const partes = (session.nombre || "PR").trim().split(/\s+/);
    avatar.textContent = ((partes[0]?.[0] || "") + (partes[1]?.[0] || "")).toUpperCase() || "PR";
    nombre.textContent = `Prof. ${session.nombre}`;
    sub.textContent = session.profesor?.especialidad || "Docente";
    rec.textContent = session.profesor?.correo || "";
  } else {
    avatar.textContent = "AD";
    nombre.textContent = "Administrador UTSD";
    sub.textContent = session.usuario || "admin@sgu.edu";
    rec.textContent = "Acceso Administrativo";
  }
}

export function navegarA(target) {
  const buttons = document.querySelectorAll(".side-btn");
  const panels = document.querySelectorAll(".tab-panel");
  buttons.forEach(b => b.classList.toggle("active", b.dataset.tab === target));
  panels.forEach(p => p.classList.toggle("active", p.id === `tab-${target}`));

  const session = getSession();
  if (!session) return;

  if (target.startsWith("est-") && session.rol === "ESTUDIANTE") {
    cargarPortalEstudiante(session.matricula, navegarA);
  }
  if (target.startsWith("prof-") && session.rol === "PROFESOR") {
    cargarPortalProfesor(session.profesor, navegarA);
  }
  if (target === "academico" && session.rol === "ADMIN") cargarAcademico();
  if (target === "institucional") cargarInstitucional();
  if (target === "campus") {
    cargarCampus();
    refrescarTamanoMapa();
  }
}

function initSidebarNav() {
  document.querySelectorAll(".side-btn").forEach(btn => {
    btn.addEventListener("click", () => navegarA(btn.dataset.tab));
  });
}