import { API, apiFetch, showToast, escapeHtml, refreshIcons } from "./api.js";

const SESSION_KEY = "sgu_session";
let loginRole = "ESTUDIANTE";

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export function initAuth(onLoginSuccess) {
  const overlay = document.getElementById("login-overlay");
  const roleBtns = document.querySelectorAll(".login-role-btn");
  const userInput = document.getElementById("login-usuario");
  const passInput = document.getElementById("login-password");
  const hint = document.getElementById("login-hint");

  roleBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      loginRole = btn.dataset.loginRole;
      roleBtns.forEach(b => b.classList.toggle("active", b === btn));
      if (loginRole === "ADMIN") {
        userInput.placeholder = "Usuario admin (admin@sgu.edu)";
        userInput.value = "admin@sgu.edu";
        passInput.value = "Admin2026!";
        hint.textContent = "Acceso demo Admin: admin@sgu.edu · Clave: Admin2026!";
      } else if (loginRole === "PROFESOR") {
        userInput.placeholder = "Correo docente (ej. elena.vargas@utsd.edu.do)";
        userInput.value = "elena.vargas@utsd.edu.do";
        passInput.value = "1234";
        hint.textContent = "Acceso demo Profesor: correo docente (ej. elena.vargas@utsd.edu.do) · Clave: 1234";
      } else {
        userInput.placeholder = "Tu matrícula (ej. 2024-0001)";
        userInput.value = "2024-0001";
        passInput.value = "1234";
        hint.textContent = "Acceso demo Estudiante: matrícula 2024-0001 o 2024-0003 · Clave: 1234";
      }
    });
  });

  document.getElementById("form-login").addEventListener("submit", async ev => {
    ev.preventDefault();
    const usuario = userInput.value.trim();
    const password = passInput.value.trim();
    const btnSubmit = document.getElementById("btn-login-submit");
    btnSubmit.disabled = true;

    try {
      let session = null;

      if (loginRole === "ADMIN") {
        if ((usuario.toLowerCase() === "admin@sgu.edu" || usuario.toLowerCase() === "admin") && password === "Admin2026!") {
          session = { rol: "ADMIN", nombre: "Administrador UTSD", usuario: "admin@sgu.edu" };
        } else {
          throw new Error("Credenciales de administrador incorrectas.");
        }
      } else if (loginRole === "PROFESOR") {
        if (password !== "1234") {
          throw new Error("Contraseña docente incorrecta (usa 1234 para pruebas).");
        }
        const profesores = await apiFetch(`${API.academico}/api/profesores`);
        const prof = profesores.find(p => String(p.correo || "").toLowerCase() === usuario.toLowerCase());
        if (!prof) {
          throw new Error("No existe un profesor registrado con ese correo.");
        }
        session = {
          rol: "PROFESOR",
          nombre: `${prof.nombres} ${prof.apellidos}`,
          profesor: prof
        };
      } else {
        if (password !== "1234" && password !== usuario) {
          throw new Error("Contraseña incorrecta (usa 1234 para pruebas).");
        }
        const est = await apiFetch(`${API.academico}/api/estudiantes/matricula/${encodeURIComponent(usuario)}`);
        if (est.estado && est.estado.toUpperCase() !== "ACTIVO") {
          throw new Error("Tu cuenta estudiantil está INACTIVA. Contacta a Registro.");
        }
        session = {
          rol: "ESTUDIANTE",
          matricula: est.matricula,
          nombre: `${est.nombres} ${est.apellidos}`,
          estudiante: est
        };
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      overlay.classList.add("hidden");
      applyRoleUI(session);
      showToast(`Bienvenido, ${session.nombre}`);
      await onLoginSuccess(session);
    } catch (err) {
      showToast(err.message, "err");
    } finally {
      btnSubmit.disabled = false;
    }
  });

  document.getElementById("btn-logout").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    document.body.removeAttribute("data-role");
    overlay.classList.remove("hidden");
    showToast("Sesión cerrada.");
  });

  const existing = getSession();
  if (existing) {
    overlay.classList.add("hidden");
    applyRoleUI(existing);
    onLoginSuccess(existing);
  }
}

export function applyRoleUI(session) {
  document.body.dataset.role = session.rol;

  const badge = document.getElementById("user-badge");
  if (session.rol === "ADMIN") {
    badge.innerHTML = `<i data-lucide="shield-check"></i><span>${escapeHtml(session.nombre)} · Admin</span>`;
  } else if (session.rol === "PROFESOR") {
    badge.innerHTML = `<i data-lucide="briefcase"></i><span>Prof. ${escapeHtml(session.nombre)}</span>`;
  } else {
    badge.innerHTML = `<i data-lucide="user"></i><span>${escapeHtml(session.nombre)} (${escapeHtml(session.matricula)})</span>`;
  }

  const chatMat = document.getElementById("chat-matricula");
  if (session.rol === "ESTUDIANTE") {
    chatMat.value = session.matricula;
    chatMat.readOnly = true;
    chatMat.title = "Vinculado automáticamente a tu matrícula";
  } else {
    chatMat.readOnly = false;
    chatMat.value = "2024-0001";
    chatMat.title = "";
  }
  refreshIcons();
}