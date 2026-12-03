import { API, apiFetch, escapeHtml } from "./api.js";

export function initAsistente() {
  const form = document.getElementById("form-chat");
  const input = document.getElementById("chat-input");

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    enviarPregunta(input.value.trim());
  });

  document.querySelectorAll(".chip-pregunta").forEach(btn => {
    btn.addEventListener("click", () => {
      input.value = btn.textContent.trim();
      enviarPregunta(input.value);
    });
  });
}

async function enviarPregunta(pregunta) {
  if (!pregunta) return;
  const input = document.getElementById("chat-input");
  const btn = document.getElementById("btn-enviar-chat");
  const box = document.getElementById("chat-mensajes");
  const matricula = document.getElementById("chat-matricula").value.trim() || null;

  agregarBurbuja(box, escapeHtml(pregunta), "msg-user");
  input.value = "";
  btn.disabled = true;

  const cargando = agregarBurbuja(
    box,
    "<em>Asistente UTSD IA analizando tu expediente y los registros universitarios...</em>",
    "msg-bot"
  );

  try {
    const data = await apiFetch(`${API.asistente}/api/asistente/preguntar`, {
      method: "POST",
      body: JSON.stringify({ pregunta, matricula })
    });

   const fuentesHtml = Array.isArray(data.fuentesConsultadas) && data.fuentesConsultadas.length
   ? `<details style="margin-top:8px;font-size:0.75rem;color:var(--muted);">
        <summary style="cursor:pointer;user-select:none;">✓ Verificado con registros oficiales UTSD (${data.fuentesConsultadas.length} fuentes)</summary>
        <div class="sources-list">${data.fuentesConsultadas.map(f => `<span class="source-pill">${escapeHtml(f)}</span>`).join("")}</div>
      </details>`
   : "";

    cargando.innerHTML = `<p>${escapeHtml(data.respuesta)}</p>${fuentesHtml}`;
  } catch (err) {
    cargando.innerHTML = `<p> Error al consultar el Asistente IA: ${escapeHtml(err.message)}</p>`;
  } finally {
    btn.disabled = false;
    box.scrollTop = box.scrollHeight;
  }
}

function agregarBurbuja(box, html, clase) {
  const div = document.createElement("div");
  div.className = `msg ${clase}`;
  div.innerHTML = html;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}