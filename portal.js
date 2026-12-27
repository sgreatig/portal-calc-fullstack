const form = document.getElementById("form-comentario");
const btnEnviar = document.getElementById("btn-enviar");
const arena = document.getElementById("runaway-arena");
const hint = document.getElementById("estado-form");

const camposIds = ["nombre", "apellidos", "escuela_compania", "estado", "ciudad", "correo", "mensaje"];

function formularioValido() {
  for (const id of camposIds) {
    const val = document.getElementById(id).value.trim();
    if (!val) return false;
  }
  const correo = document.getElementById("correo").value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function actualizarEstadoBoton() {
  if (formularioValido()) {
    btnEnviar.classList.remove("locked");
    btnEnviar.classList.add("unlocked");
    btnEnviar.style.left = "50%";
    btnEnviar.style.top = "50%";
    hint.textContent = "✅ ¡Formulario listo! Ya puedes publicar tu participación.";
    hint.style.color = "#a6e3a1";
  } else {
    btnEnviar.classList.remove("unlocked");
    btnEnviar.classList.add("locked");
    hint.textContent = "🔒 Completa todos los campos para atrapar el botón.";
    hint.style.color = "#FFD54F";
  }
}

function huirBoton() {
  if (formularioValido()) return;
  const maxX = arena.clientWidth - btnEnviar.offsetWidth - 12;
  const maxY = arena.clientHeight - btnEnviar.offsetHeight - 12;
  const randX = Math.max(12, Math.floor(Math.random() * maxX)) + btnEnviar.offsetWidth / 2;
  const randY = Math.max(12, Math.floor(Math.random() * maxY)) + btnEnviar.offsetHeight / 2;
  btnEnviar.style.left = `${randX}px`;
  btnEnviar.style.top = `${randY}px`;
}

camposIds.forEach(id => {
  document.getElementById(id).addEventListener("input", actualizarEstadoBoton);
});

btnEnviar.addEventListener("mouseenter", huirBoton);
btnEnviar.addEventListener("touchstart", (e) => {
  if (!formularioValido()) {
    e.preventDefault();
    huirBoton();
  }
});

function lanzarAnimacion(tipo) {
  const overlay = document.getElementById("animacion-overlay");
  overlay.innerHTML = "";

  if (tipo === "Crítica constructiva") {
    const cols = 6, rows = 3, brickW = 50, brickH = 22;
    const startX = (window.innerWidth - cols * brickW) / 2;
    let delay = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const offset = (r % 2 === 1) ? 14 : 0;
        const targetX = startX + c * brickW + offset;
        const targetY = window.innerHeight - (r + 1) * brickH - 18;

        const el = document.createElement("div");
        el.className = "falling-brick";
        el.style.left = `${targetX}px`;
        el.style.top = `-70px`;
        el.innerHTML = `<div class="parachute"></div><div class="brick-block"></div>`;
        overlay.appendChild(el);

        setTimeout(() => { el.style.top = `${targetY - 30}px`; }, delay);
        setTimeout(() => {
          const para = el.querySelector(".parachute");
          if (para) para.style.opacity = "0";
        }, delay + 1450);

        delay += 90;
      }
    }

    setTimeout(() => { overlay.querySelectorAll(".falling-brick").forEach(b => b.style.opacity = "0"); }, 3600);
    setTimeout(() => { overlay.innerHTML = ""; }, 4500);

  } else if (tipo === "Saludo") {
    const corazones = ["❤️", "💖", "🎈", "💚", "💛"];
    for (let i = 0; i < 22; i++) {
      setTimeout(() => {
        const h = document.createElement("div");
        h.className = "falling-heart";
        h.textContent = corazones[i % corazones.length];
        h.style.left = `${Math.random() * 92 + 2}vw`;
        overlay.appendChild(h);
        setTimeout(() => h.remove(), 3300);
      }, i * 110);
    }
  } else {
    const iconos = tipo === "Sugerencia" ? ["💡", "✨"] : (tipo === "Reclamación" ? ["🛠️", "📋"] : ["💬", "⭐"]);
    for (let i = 0; i < 16; i++) {
      setTimeout(() => {
        const h = document.createElement("div");
        h.className = "falling-heart";
        h.textContent = iconos[i % iconos.length];
        h.style.left = `${Math.random() * 92 + 2}vw`;
        overlay.appendChild(h);
        setTimeout(() => h.remove(), 3000);
      }, i * 100);
    }
  }
}

async function cargarVisitas() {
  try {
    const res = await fetch("/api/visitas");
    const data = await res.json();
    document.getElementById("contador-visitas").textContent = data.total_visitas;
  } catch {
    document.getElementById("contador-visitas").textContent = "1";
  }
}

async function cargarComentarios() {
  const cont = document.getElementById("lista-comentarios");
  try {
    const res = await fetch("/api/comentarios");
    const lista = await res.json();
    document.getElementById("total-resenas").textContent = lista.length;

    if (!lista.length) {
      cont.innerHTML = `<p class="empty-msg">Aún no hay participaciones. ¡Sé el primero!</p>`;
      return;
    }

    cont.innerHTML = lista.map(item => `
      <article class="comment-item">
        <div class="comment-top">
          <span class="comment-author">${item.nombre_completo}</span>
          <span class="comment-tag">${item.tipo_comentario}</span>
        </div>
        <div class="comment-meta">🏢 ${item.escuela_compania} • 📍 ${item.ciudad}, ${item.estado} • 🕒 ${item.fecha}</div>
        <p class="comment-body">${item.mensaje}</p>
      </article>
    `).join("");
  } catch {
    cont.innerHTML = `<p class="empty-msg">Error conectando con PostgreSQL.</p>`;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!formularioValido()) {
    huirBoton();
    return;
  }

  const payload = {
    tipo_comentario: document.getElementById("tipo_comentario").value,
    nombre: document.getElementById("nombre").value.trim(),
    apellidos: document.getElementById("apellidos").value.trim(),
    escuela_compania: document.getElementById("escuela_compania").value.trim(),
    estado: document.getElementById("estado").value.trim(),
    ciudad: document.getElementById("ciudad").value.trim(),
    correo: document.getElementById("correo").value.trim(),
    mensaje: document.getElementById("mensaje").value.trim(),
  };

  const res = await fetch("/api/comentarios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    lanzarAnimacion(payload.tipo_comentario);
    document.getElementById("mensaje").value = "";
    actualizarEstadoBoton();
    await cargarComentarios();
  } else {
    const err = await res.json();
    alert("Error al guardar: " + (err.detail || "Verifica los datos"));
  }
});

document.getElementById("btn-refrescar").addEventListener("click", cargarComentarios);

cargarVisitas();
cargarComentarios();
