// ================= NAVEGACIÓN POR PESTAÑAS =================
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// ================= 1. CIENTÍFICA E INGENIERÍA =================
let expresion = "";
let esResultado = false;
let modoRadianes = false;

const pantalla = document.getElementById("pantalla-cientifica");
const btnModo = document.getElementById("btn-modo-angular");

btnModo.addEventListener("click", () => {
  modoRadianes = !modoRadianes;
  btnModo.textContent = modoRadianes ? "Modo: RAD" : "Modo: DEG";
  btnModo.className = modoRadianes ? "btn-mode rad" : "btn-mode deg";
});

function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) throw new Error("Factorial requiere entero >= 0");
  if (n > 170) throw new Error("Desbordamiento");
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function raizN(indice, valor) {
  if (indice === 0) throw new Error("Índice 0 no válido");
  if (valor < 0) {
    if (Number.isInteger(indice) && Math.abs(indice) % 2 === 1) {
      return -Math.pow(-valor, 1 / indice);
    }
    throw new Error("Raíz par de negativo");
  }
  return Math.pow(valor, 1 / indice);
}

function rectAPolar(x, y) {
  const mag = Math.hypot(x, y);
  const rad = Math.atan2(y, x);
  const ang = modoRadianes ? `${rad.toFixed(4)} rad` : `${(rad * 180 / Math.PI).toFixed(4)}°`;
  return `${Number(mag.toFixed(4))} ∠ ${ang}`;
}

function evaluarCientifica(exprRaw) {
  if (!exprRaw.trim()) return "0";
  try {
    let expr = exprRaw.trim()
      .replace(/\^/g, "**")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "Math.PI")
      .replace(/sin⁻¹\(/g, "asin(")
      .replace(/cos⁻¹\(/g, "acos(")
      .replace(/tan⁻¹\(/g, "atan(")
      .replace(/R→P\(/g, "rectAPolar(")
      .replace(/∛\(/g, "cbrt(")
      .replace(/(\([^()]+\)|\d+(?:\.\d+)?)\s*ˣ√\s*\(([^()]+)\)/g, "raizN($1, $2)")
      .replace(/(\([^()]+\)|\d+(?:\.\d+)?)\s*ˣ√\s*(-?\d+(?:\.\d+)?)/g, "raizN($1, $2)")
      .replace(/√\(/g, "Math.sqrt(");

    // Factorial: 5! -> factorial(5)
    expr = expr.replace(/(\d+)!/g, "factorial($1)");
    expr = expr.replace(/(\([^()]+\))!/g, "factorial$1");
    // Porcentaje cuando '%' va al final o antes de operador/paréntesis; módulo cuando va entre dos números
    expr = expr.replace(/(\d+(?:\.\d+)?|\))%(?!\s*(?:\d|\.|\(|[A-Za-z_]))/g, "($1/100)");
    // Multiplicación implícita
    expr = expr.replace(/(\d)(\(|Math\.PI|sin|cos|tan|asin|acos|atan|sqrt|cbrt|log|ln)/g, "$1*$2");
    expr = expr.replace(/(\))(\d|\()/g, "$1*$2");

    const sin = x => Math.sin(modoRadianes ? x : x * Math.PI / 180);
    const cos = x => Math.cos(modoRadianes ? x : x * Math.PI / 180);
    const tan = x => Math.tan(modoRadianes ? x : x * Math.PI / 180);
    const asin = x => modoRadianes ? Math.asin(x) : Math.asin(x) * 180 / Math.PI;
    const acos = x => modoRadianes ? Math.acos(x) : Math.acos(x) * 180 / Math.PI;
    const atan = x => modoRadianes ? Math.atan(x) : Math.atan(x) * 180 / Math.PI;
    const log = x => Math.log10(x);
    const ln = x => Math.log(x);
    const cbrt = x => raizN(3, x);

    const fn = new Function(
      "sin", "cos", "tan", "asin", "acos", "atan", "log", "ln", "cbrt", "raizN", "factorial", "rectAPolar",
      `return (${expr});`
    );
    const res = fn(sin, cos, tan, asin, acos, atan, log, ln, cbrt, raizN, factorial, rectAPolar);

    if (typeof res === "string") return res;
    if (typeof res === "number") {
      if (!Number.isFinite(res)) return "Error matemático";
      return String(Number(res.toFixed(8)));
    }
    return String(res);
  } catch (e) {
    return "Error de sintaxis";
  }
}

const envolventes = new Set(["sin(", "cos(", "tan(", "sin⁻¹(", "cos⁻¹(", "tan⁻¹(", "√(", "∛(", "log(", "ln(", "R→P("]);
const opsCont = new Set(["+", "-", "×", "÷", "^", "ˣ√(", "ˣ√", "%"]);

document.querySelectorAll("#tab-cientifica button[data-val]").forEach(btn => {
  btn.addEventListener("click", () => {
    const val = btn.dataset.val;
    const limpio = expresion.trim();

    if (val === "C") {
      expresion = "";
      esResultado = false;
    } else if (val === "DEL") {
      esResultado = false;
      const tokens = ["sin⁻¹(", "cos⁻¹(", "tan⁻¹(", "R→P(", "sin(", "cos(", "tan(", "log(", "ln(", "√(", "∛(", "ˣ√(", "ˣ√", "×10^-", "*10^-"];
      const match = tokens.find(t => expresion.endsWith(t));
      expresion = match ? expresion.slice(0, -match.length) : expresion.slice(0, -1);
    } else if (val === "=") {
      const resSci = evaluarCientifica(limpio);
      if (limpio) {
        const valReusar = (!resSci.startsWith("Error") && !resSci.includes("∠")) ? resSci : limpio;
        agregarHistorial("sci", `${limpio} = ${resSci}`, valReusar);
      }
      expresion = resSci;
      esResultado = !expresion.startsWith("Error");
    } else if (envolventes.has(val) && limpio && !limpio.startsWith("Error") && !/[+\-×÷^(,%]$/.test(limpio)) {
      // Arropa visualmente el valor actual en pantalla y espera a que el usuario presione '='
      if (val === "R→P(" && !limpio.includes(",")) {
        expresion = `R→P(${limpio},`;
      } else {
        expresion = `${val}${limpio})`;
      }
      esResultado = false;
    } else if (esResultado && limpio) {
      if (val === "!") {
        expresion = /[+\-×÷^ ]/.test(limpio) ? `(${limpio})!` : `${limpio}!`;
      } else if (opsCont.has(val) || val.startsWith("×10^") || val.startsWith("*10^")) {
        expresion = limpio + val;
      } else {
        expresion = val;
      }
      esResultado = false;
    } else {
      if (limpio.startsWith("Error")) expresion = "";
      esResultado = false;
      expresion += val;
    }
    pantalla.value = expresion;
  });
});

// ================= 2. ÁLGEBRA BOOLEANA =================
const inputBool = document.getElementById("input-booleana");
const salidaBool = document.getElementById("salida-booleana");
const eqBox = document.getElementById("ecuaciones-booleana");
const tablaVer = document.getElementById("tabla-verdad");

document.querySelectorAll("#tab-booleana button[data-bval]").forEach(btn => {
  btn.addEventListener("click", () => {
    inputBool.value += btn.dataset.bval;
  });
});

document.getElementById("btn-bool-del").addEventListener("click", () => {
  inputBool.value = inputBool.value.slice(0, -1);
});

document.getElementById("btn-bool-clear").addEventListener("click", () => {
  inputBool.value = "";
  salidaBool.textContent = "SALIDA ACTUAL: -";
  eqBox.innerHTML = "<div><strong>Ecuación Reducida:</strong> -</div><div><strong>Equiv. De Morgan:</strong> -</div>";
  tablaVer.textContent = "Tabla de verdad aquí...";
});

function evaluarBooleana() {
  const raw = inputBool.value.trim();
  if (!raw) return;
  try {
    let s = raw.toUpperCase()
      .replace(/[’´]/g, "'")
      .replace(/\+/g, " OR ")
      .replace(/[·*×]/g, " AND ")
      .replace(/[~!]/g, " NOT ");

    const rawTokens = s.match(/\b(?:XNOR|NAND|NOR|XOR|AND|OR|NOT)\b|[A-H01]|\(|\)|'/g);
    if (!rawTokens) throw new Error("Expresión inválida");

    const tokens = [];
    for (const tok of rawTokens) {
      if (tok === "'") {
        if (!tokens.length) throw new Error("Apóstrofe mal ubicado");
        if (tokens[tokens.length - 1] === ")") {
          let nivel = 0, idx = tokens.length - 1;
          while (idx >= 0) {
            if (tokens[idx] === ")") nivel++;
            else if (tokens[idx] === "(") { nivel--; if (nivel === 0) break; }
            idx--;
          }
          if (nivel !== 0) throw new Error("Paréntesis desbalanceados");
          tokens.splice(idx, 0, "NOT");
        } else if (/^[A-H01]$/.test(tokens[tokens.length - 1])) {
          const v = tokens.pop();
          tokens.push("NOT", v);
        }
      } else {
        tokens.push(tok);
      }
    }

    const finalTokens = [];
    for (let i = 0; i < tokens.length; i++) {
      finalTokens.push(tokens[i]);
      if (i + 1 < tokens.length) {
        const cur = tokens[i], nxt = tokens[i + 1];
        const finOp = /^[A-H01]$/.test(cur) || cur === ")";
        const iniOp = /^[A-H01]$/.test(nxt) || nxt === "(" || nxt === "NOT";
        if (finOp && iniOp) finalTokens.push("AND");
      }
    }

    const vars = [...new Set(finalTokens.filter(t => /^[A-H]$/.test(t)))].sort();
    if (!vars.length) throw new Error("Usa variables A, B, C, D");

    let jsExpr = finalTokens.join(" ");
    for (let k = 0; k < 8; k++) {
      jsExpr = jsExpr
        .replace(/(\([^()]+\)|NOT\s+[A-H01]|[A-H01])\s+NAND\s+(\([^()]+\)|NOT\s+[A-H01]|[A-H01])/g, "(!($1 && $2))")
        .replace(/(\([^()]+\)|NOT\s+[A-H01]|[A-H01])\s+NOR\s+(\([^()]+\)|NOT\s+[A-H01]|[A-H01])/g, "(!($1 || $2))")
        .replace(/(\([^()]+\)|NOT\s+[A-H01]|[A-H01])\s+XNOR\s+(\([^()]+\)|NOT\s+[A-H01]|[A-H01])/g, "(!(Boolean($1) !== Boolean($2)))");
    }
    jsExpr = jsExpr
      .replace(/\bXOR\b/g, "!==")
      .replace(/\bAND\b/g, "&&")
      .replace(/\bOR\b/g, "||")
      .replace(/\bNOT\b/g, "!");

    const fn = new Function(...vars, `return Number(Boolean(${jsExpr}));`);

    // Salida puntual
    const valsPuntual = vars.map(v => {
      const chk = document.getElementById(`chk-${v}`);
      return chk && chk.checked ? 1 : 0;
    });
    const outActual = fn(...valsPuntual);
    salidaBool.textContent = `SALIDA ACTUAL: ${outActual}`;
    salidaBool.style.color = "var(--green)";

    // Tabla de verdad y mintérminos
    const total = 1 << vars.length;
    const filas = [`${vars.join(" | ")} | SALIDA`, "-".repeat(vars.length * 4 + 7)];
    const minterms = [];

    for (let i = 0; i < total; i++) {
      const comb = vars.map((_, idx) => (i >> (vars.length - 1 - idx)) & 1);
      const r = fn(...comb);
      filas.push(`${comb.join(" | ")} |   ${r}`);
      if (r === 1) minterms.push(comb);
    }

    const reducida = quineMcCluskey(vars, minterms);
    let demorgan = reducida;
    if (reducida.includes(" + ")) {
      const terms = reducida.split(" + ").map(t => t.includes("·") ? `(${t})'` : (t.endsWith("'") ? t.slice(0, -1) : `${t}'`));
      demorgan = `(${terms.join(" · ")})'`;
    } else if (reducida.includes("·")) {
      const facs = reducida.split("·").map(f => f.endsWith("'") ? f.slice(0, -1) : `${f}'`);
      demorgan = `(${facs.join(" + ")})'`;
    }

    eqBox.innerHTML = `<div><strong>Ecuación Reducida:</strong> ${reducida}</div><div><strong>Equiv. De Morgan:</strong> ${demorgan}</div>`;
    if (!window._skipBoolHist) agregarHistorial("bool", `${raw} => ${reducida}`, raw);
    tablaVer.textContent = filas.join("\n");
  } catch (err) {
    salidaBool.textContent = "SALIDA: ERROR DE SINTAXIS";
    salidaBool.style.color = "var(--red)";
  }
}

function quineMcCluskey(vars, minterms) {
  const n = vars.length;
  if (!minterms.length) return "0 (Siempre Falso)";
  if (minterms.length === (1 << n)) return "1 (Siempre Verdadero)";

  let grupos = new Map();
  minterms.forEach(m => {
    const ones = m.reduce((a, b) => a + b, 0);
    if (!grupos.has(ones)) grupos.set(ones, new Set());
    grupos.get(ones).add(m.join(","));
  });

  const primos = new Set();
  while (grupos.size > 0) {
    const nuevos = new Map();
    const usados = new Set();
    const claves = [...grupos.keys()].sort((a, b) => a - b);

    for (let i = 0; i < claves.length - 1; i++) {
      for (const s1 of grupos.get(claves[i])) {
        for (const s2 of grupos.get(claves[i + 1])) {
          const t1 = s1.split(","), t2 = s2.split(",");
          const diffs = [];
          for (let idx = 0; idx < n; idx++) if (t1[idx] !== t2[idx]) diffs.push(idx);
          if (diffs.length === 1) {
            usados.add(s1); usados.add(s2);
            const comb = [...t1]; comb[diffs[0]] = "-";
            const ones = comb.filter(x => x === "1").length;
            if (!nuevos.has(ones)) nuevos.set(ones, new Set());
            nuevos.get(ones).add(comb.join(","));
          }
        }
      }
    }
    for (const g of grupos.values()) {
      for (const t of g) if (!usados.has(t)) primos.add(t);
    }
    grupos = nuevos;
  }

  const cubiertos = new Set();
  const terminos = [];
  const listaPrimos = [...primos].sort((a, b) => (b.match(/-/g) || []).length - (a.match(/-/g) || []).length);

  for (const pStr of listaPrimos) {
    const imp = pStr.split(",");
    let cubre = false;
    minterms.forEach((m, mIdx) => {
      if (!cubiertos.has(mIdx) && imp.every((v, i) => v === "-" || Number(v) === m[i])) {
        cubre = true;
        cubiertos.add(mIdx);
      }
    });
    if (cubre) {
      const partes = imp.map((v, i) => v === "1" ? vars[i] : (v === "0" ? `${vars[i]}'` : null)).filter(Boolean);
      terminos.push(partes.join("·"));
    }
  }
  return terminos.join(" + ");
}

document.getElementById("btn-eval-bool").addEventListener("click", evaluarBooleana);
["chk-A", "chk-B", "chk-C", "chk-D"].forEach(id => {
  document.getElementById(id).addEventListener("change", evaluarBooleana);
});

// ================= 3. BASES Y BITS (DINÁMICO + CORRIMIENTO) =================
let base1 = 10, base2 = 10, opBase = "+";

function convertirCampoAlCambiarBase(inputId, viejaBase, nuevaBase) {
  const el = document.getElementById(inputId);
  const txt = el.value.trim();
  if (!txt) return;
  const num = parseInt(txt, viejaBase);
  if (!Number.isNaN(num)) {
    el.value = num.toString(nuevaBase).toUpperCase();
  }
}

document.querySelectorAll("#base1-radios .rad-btn").forEach(b => {
  b.addEventListener("click", () => {
    const nueva = Number(b.dataset.base);
    if (nueva !== base1) {
      convertirCampoAlCambiarBase("base-val1", base1, nueva);
      base1 = nueva;
    }
    document.querySelectorAll("#base1-radios .rad-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    calcularBases(true);
  });
});

document.querySelectorAll("#base2-radios .rad-btn").forEach(b => {
  b.addEventListener("click", () => {
    const nueva = Number(b.dataset.base);
    if (nueva !== base2) {
      convertirCampoAlCambiarBase("base-val2", base2, nueva);
      base2 = nueva;
    }
    document.querySelectorAll("#base2-radios .rad-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    calcularBases(true);
  });
});

document.querySelectorAll("#base-ops .op-b-btn").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#base-ops .op-b-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    opBase = b.dataset.op;
    if (opBase === "<<" || opBase === ">>") {
      if (!document.getElementById("base-val2").value.trim()) {
        document.getElementById("base-val2").value = "1";
      }
      calcularBases(false);
    }
  });
});

function calcularBases(omitirHist = false) {
  const v1 = document.getElementById("base-val1").value.trim();
  const v2 = document.getElementById("base-val2").value.trim() || "0";
  if (!v1) return;

  const n1 = parseInt(v1, base1);
  const n2 = parseInt(v2, base2);
  if (Number.isNaN(n1) || Number.isNaN(n2)) {
    ["res-dec", "res-bin", "res-hex", "res-oct"].forEach(id => document.getElementById(id).textContent = "ERROR");
    return;
  }

  let res = 0;
  if (opBase === "+") res = n1 + n2;
  else if (opBase === "-") res = n1 - n2;
  else if (opBase === "*") res = n1 * n2;
  else if (opBase === "/") res = n2 === 0 ? NaN : Math.trunc(n1 / n2);
  else if (opBase === "<<") res = n1 << n2;
  else if (opBase === ">>") res = n1 >> n2;
  else if (opBase === "AND") res = n1 & n2;
  else if (opBase === "OR") res = n1 | n2;
  else if (opBase === "XOR") res = n1 ^ n2;

  if (Number.isNaN(res)) {
    ["res-dec", "res-bin", "res-hex", "res-oct"].forEach(id => document.getElementById(id).textContent = "ERROR");
    return;
  }

  document.getElementById("res-dec").textContent = res.toString(10);
  document.getElementById("res-bin").textContent = "0b" + res.toString(2);
  document.getElementById("res-hex").textContent = "0x" + res.toString(16).toUpperCase();
  document.getElementById("res-oct").textContent = "0o" + res.toString(8);
  if (!omitirHist) {
    const noms = {10: "DEC", 2: "BIN", 16: "HEX", 8: "OCT"};
    agregarHistorial("base", `${v1}(${noms[base1]}) ${opBase} ${v2}(${noms[base2]}) = DEC ${res.toString(10)} | HEX ${res.toString(16).toUpperCase()}`, {v1, base1, opBase, v2, base2});
  }
}

document.getElementById("btn-bases-calc").addEventListener("click", calcularBases);
document.getElementById("btn-bases-clear").addEventListener("click", () => {
  document.getElementById("base-val1").value = "";
  document.getElementById("base-val2").value = "0";
  ["res-dec", "res-bin", "res-hex", "res-oct"].forEach(id => document.getElementById(id).textContent = "-");
});

// ================= 4. DEMOS DE GUÍA =================
document.getElementById("demo-fasor").addEventListener("click", () => {
  document.querySelector('[data-tab="tab-cientifica"]').click();
  expresion = "R→P(3,4)";
  esResultado = false;
  pantalla.value = expresion;
});

document.getElementById("demo-bool").addEventListener("click", () => {
  document.querySelector('[data-tab="tab-booleana"]').click();
  inputBool.value = "(A'BC) or (CD)";
  evaluarBooleana();
});

document.getElementById("demo-hex").addEventListener("click", () => {
  document.querySelector('[data-tab="tab-bases"]').click();
  document.getElementById("base-val1").value = "FF";
  document.querySelector('#base1-radios [data-base="16"]').click();
  document.getElementById("base-val2").value = "0";
  calcularBases();
});

// Registrar Service Worker para modo Offline / PWA
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}


// ================= GESTOR DE HISTORIAL DESPLEGABLE (SCI / BOOL / BASE) =================
const historiales = { sci: [], bool: [], base: [] };

function refrescarHistorialUI(tipo) {
  const lista = document.getElementById(`hist-list-${tipo}`);
  const btn = document.querySelector(`.btn-hist-toggle[data-hist="${tipo}"]`);
  const drawer = document.getElementById(`hist-drawer-${tipo}`);
  if (!lista || !btn || !drawer) return;

  lista.innerHTML = "";
  historiales[tipo].forEach(item => {
    const li = document.createElement("li");
    li.textContent = item.label;
    li.addEventListener("click", () => {
      if (tipo === "sci") {
        expresion = item.payload;
        esResultado = false;
        pantalla.value = expresion;
      } else if (tipo === "bool") {
        inputBool.value = item.payload;
        window._skipBoolHist = true;
        evaluarBooleana();
        window._skipBoolHist = false;
      } else if (tipo === "base") {
        const p = item.payload;
        base1 = p.base1; base2 = p.base2; opBase = p.opBase;
        document.querySelectorAll("#base1-radios .rad-btn").forEach(x => x.classList.toggle("active", Number(x.dataset.base) === base1));
        document.querySelectorAll("#base2-radios .rad-btn").forEach(x => x.classList.toggle("active", Number(x.dataset.base) === base2));
        document.querySelectorAll("#base-ops .op-b-btn").forEach(x => x.classList.toggle("active", x.dataset.op === opBase));
        document.getElementById("base-val1").value = p.v1;
        document.getElementById("base-val2").value = p.v2;
        calcularBases(true);
      }
      drawer.classList.add("hidden");
      refrescarHistorialUI(tipo);
    });
    lista.appendChild(li);
  });

  const esEn = document.getElementById("btn-lang")?.textContent === "ES";
  const tit = esEn ? "History" : "Historial";
  const flecha = drawer.classList.contains("hidden") ? "▼" : "▲";
  btn.textContent = `🕒 ${tit} (${historiales[tipo].length}) ${flecha}`;
}

function agregarHistorial(tipo, label, payload) {
  historiales[tipo].unshift({ label, payload });
  refrescarHistorialUI(tipo);
}

document.querySelectorAll(".btn-hist-toggle").forEach(btn => {
  btn.addEventListener("click", () => {
    const tipo = btn.dataset.hist;
    document.getElementById(`hist-drawer-${tipo}`).classList.toggle("hidden");
    refrescarHistorialUI(tipo);
  });
});

document.querySelectorAll(".btn-hist-clear").forEach(btn => {
  btn.addEventListener("click", () => {
    const tipo = btn.dataset.hist;
    historiales[tipo] = [];
    refrescarHistorialUI(tipo);
  });
});