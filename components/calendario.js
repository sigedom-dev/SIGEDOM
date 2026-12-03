const EVENTOS = [
  { id: "ev1", titulo: "Evento 1", data: "2026-12-16", descricao: "Texto texto texto texto texto", inicio: "19:00", fim: "21:00", local: "Texto texto texto texto texto" },
  { id: "ev2", titulo: "Evento 2", data: "2026-12-18", descricao: "Texto texto texto texto texto", inicio: "18:00", fim: "20:00", local: "Texto texto texto texto texto" }
];

const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const CHAVE_SALVOS = "calendario:eventos-salvos";
const CHAVE_SOLICITACOES = "calendario:solicitacoes";

/* ---------- Armazenamento (localStorage) ---------- */
function ler(chave, padrao) {
  try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; }
  catch { return padrao; }
}
function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); }
  catch { alert("Não foi possível gravar os dados neste navegador."); }
}

let salvos = ler(CHAVE_SALVOS, []);
let solicitacoes = ler(CHAVE_SOLICITACOES, []);
let editandoId = null;

/* ---------- Utilitários ---------- */
const esc = (t) => String(t).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function partesData(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return { dia: String(d).padStart(2, "0"), mes: MESES[m - 1] };
}

function hojeISO() {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}

const ICONE_ESTRELA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.5l6.1-.7z"/></svg>`;
const ICONE_EDITAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-5"/><path d="M18.5 3.5a2.1 2.1 0 0 1 3 3L12 16l-4 1 1-4z"/></svg>`;
const ICONE_LIXO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;

function cartaoData(iso) {
  const { dia, mes } = partesData(iso);
  return `<div class="evento__data"><span class="evento__dia">${dia}</span><span class="evento__mes">${mes}</span></div>`;
}

/* ---------- Lista: Agenda ---------- */
const listaAgenda = document.getElementById("lista-agenda");

function renderizarAgenda() {
  const ordenados = [...EVENTOS].sort((a, b) => a.data.localeCompare(b.data));

  if (!ordenados.length) {
    listaAgenda.innerHTML = `<p class="vazio">Nenhum evento registrado por enquanto.</p>`;
    return;
  }

  listaAgenda.innerHTML = ordenados.map((e) => {
    const salvo = salvos.includes(e.id);
    return `
      <article class="evento">
        ${cartaoData(e.data)}
        <div class="evento__info">
          <h3>${esc(e.titulo)}</h3>
          <p><b>Descrição:</b> ${esc(e.descricao)}</p>
          <p><b>Horário:</b> ${esc(e.inicio)} - ${esc(e.fim)}</p>
          <p><b>Local:</b> ${esc(e.local)}</p>
        </div>
        <div class="evento__acoes">
          <button class="icone-btn icone-btn--estrela" type="button" data-salvar="${esc(e.id)}"
                  aria-pressed="${salvo}" aria-label="${salvo ? "Remover dos salvos" : "Salvar evento"}: ${esc(e.titulo)}">
            ${ICONE_ESTRELA}<span>${salvo ? "Salvo" : "Salvar"}</span>
          </button>
        </div>
      </article>`;
  }).join("");
}

listaAgenda.addEventListener("click", (ev) => {
  const botao = ev.target.closest("[data-salvar]");
  if (!botao) return;
  const id = botao.dataset.salvar;
  salvos = salvos.includes(id) ? salvos.filter((s) => s !== id) : [...salvos, id];
  gravar(CHAVE_SALVOS, salvos);
  renderizarAgenda();
  document.querySelector(`[data-salvar="${id}"]`)?.focus();
});

/* ---------- Lista: Solicitações ---------- */
const itensSolicitacoes = document.getElementById("itens-solicitacoes");

function renderizarSolicitacoes() {
  if (!solicitacoes.length) {
    itensSolicitacoes.innerHTML = `<p class="vazio">Você ainda não enviou nenhuma solicitação. Use o botão acima para solicitar um evento.</p>`;
    return;
  }

  const ordenadas = [...solicitacoes].sort((a, b) => a.data.localeCompare(b.data));

  itensSolicitacoes.innerHTML = ordenadas.map((s) => `
    <article class="evento evento--solicitacao">
      ${cartaoData(s.data)}
      <div class="evento__info">
        <h3>${esc(s.tipo)}</h3>
        <p><b>Descrição:</b> ${esc(s.descricao)}</p>
        <p><b>Horário:</b> ${esc(s.inicio)} - ${esc(s.fim)}</p>
        <p><b>Local:</b> ${esc(s.endereco)}</p>
      </div>
      <div class="evento__acoes">
        <div class="evento__botoes">
          <button class="icone-btn" type="button" data-editar="${s.id}" aria-label="Editar solicitação ${esc(s.tipo)}">${ICONE_EDITAR}<span>Editar</span></button>
          <button class="icone-btn" type="button" data-excluir="${s.id}" aria-label="Excluir solicitação ${esc(s.tipo)}">${ICONE_LIXO}<span>Excluir</span></button>
        </div>
        <span class="status">Status: Em análise</span>
      </div>
    </article>`).join("");
}

itensSolicitacoes.addEventListener("click", (ev) => {
  const editar = ev.target.closest("[data-editar]");
  const excluir = ev.target.closest("[data-excluir]");

  if (editar) abrirFormulario(editar.dataset.editar);

  if (excluir && confirm("Deseja realmente excluir esta solicitação?")) {
    solicitacoes = solicitacoes.filter((s) => s.id !== excluir.dataset.excluir);
    gravar(CHAVE_SOLICITACOES, solicitacoes);
    renderizarSolicitacoes();
  }
});

/* ---------- Botões Agenda / Solicitações ---------- */
const btnAgenda = document.getElementById("btn-agenda");
const btnSolicitacoes = document.getElementById("btn-solicitacoes");
const listaSolicitacoes = document.getElementById("lista-solicitacoes");

function mostrarLista(qual) {
  const agenda = qual === "agenda";
  listaAgenda.hidden = !agenda;
  listaSolicitacoes.hidden = agenda;
  btnAgenda.setAttribute("aria-expanded", agenda);
  btnSolicitacoes.setAttribute("aria-expanded", !agenda);
}

btnAgenda.addEventListener("click", () => mostrarLista("agenda"));
btnSolicitacoes.addEventListener("click", () => mostrarLista("solicitacoes"));

/* ---------- Formulário ---------- */
const modal = document.getElementById("modal");
const form = document.getElementById("form-solicitacao");
const tituloModal = document.getElementById("modal-titulo-texto");
const textoEnviar = document.getElementById("btn-enviar-texto");

function limparErros() {
  form.querySelectorAll(".campo").forEach((c) => {
    c.classList.remove("invalido");
    c.querySelector(".erro").textContent = "";
  });
}

function abrirFormulario(id = null) {
  editandoId = id;
  form.reset();
  limparErros();
  form.elements.data.min = hojeISO();

  if (id) {
    const s = solicitacoes.find((x) => x.id === id);
    ["nome", "telefone", "email", "endereco", "data", "inicio", "fim", "descricao", "tipo"]
      .forEach((campo) => { form.elements[campo].value = s[campo]; });
  }

  tituloModal.textContent = id ? "Editar Solicitação" : "Solicitar Evento";
  textoEnviar.textContent = id ? "Salvar Alterações" : "Enviar Solicitação";
  modal.showModal();
  form.elements.nome.focus();
}

document.getElementById("btn-novo").addEventListener("click", () => abrirFormulario());
document.getElementById("modal-fechar").addEventListener("click", () => modal.close());
modal.addEventListener("click", (ev) => { if (ev.target === modal) modal.close(); });

/* Máscaras e filtros de digitação */
form.elements.telefone.addEventListener("input", (ev) => {
  const n = ev.target.value.replace(/\D/g, "").slice(0, 11);
  let t = n;
  if (n.length > 10) t = `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  else if (n.length > 6) t = `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  else if (n.length > 2) t = `(${n.slice(0, 2)}) ${n.slice(2)}`;
  else if (n.length) t = `(${n}`;
  ev.target.value = t;
});

form.elements.nome.addEventListener("input", (ev) => {
  ev.target.value = ev.target.value.replace(/[^A-Za-zÀ-ÿ' ]/g, "");
});

const MENSAGENS = {
  nome: "Informe o nome completo, só com letras (mínimo 3).",
  telefone: "Use o formato (88) 99999-9999.",
  email: "Informe um email válido, como nome@exemplo.com.",
  endereco: "Informe o endereço (mínimo 5 caracteres).",
  data: "Escolha uma data a partir de hoje.",
  inicio: "Informe o horário de início e de término.",
  fim: "Informe o horário de início e de término.",
  descricao: "Descreva o evento (mínimo 10 caracteres).",
  tipo: "Selecione o tipo de apresentação."
};

function validar() {
  limparErros();
  let valido = true;

  for (const campo of Object.keys(MENSAGENS)) {
    const el = form.elements[campo];
    el.setCustomValidity("");
    let msg = "";

    if (!el.checkValidity()) msg = MENSAGENS[campo];
    if (campo === "data" && el.value && el.value < hojeISO()) msg = MENSAGENS.data;
    if (campo === "fim" && form.elements.inicio.value && el.value && el.value <= form.elements.inicio.value)
      msg = "O término deve ser depois do início.";

    if (msg) {
      const caixa = el.closest(".campo");
      if (!caixa.classList.contains("invalido")) {
        caixa.classList.add("invalido");
        caixa.querySelector(".erro").textContent = msg;
      }
      if (valido) el.focus();
      valido = false;
    }
  }
  return valido;
}

form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  if (!validar()) return;

  const dados = {
    nome: form.elements.nome.value.trim(),
    telefone: form.elements.telefone.value,
    email: form.elements.email.value.trim(),
    endereco: form.elements.endereco.value.trim(),
    data: form.elements.data.value,
    inicio: form.elements.inicio.value,
    fim: form.elements.fim.value,
    descricao: form.elements.descricao.value.trim(),
    tipo: form.elements.tipo.value
  };

  if (editandoId) {
    solicitacoes = solicitacoes.map((s) => (s.id === editandoId ? { ...s, ...dados } : s));
  } else {
    solicitacoes.push({ id: `sol-${Date.now()}`, status: "Em análise", ...dados });
  }

  gravar(CHAVE_SOLICITACOES, solicitacoes);
  renderizarSolicitacoes();
  modal.close();
  mostrarLista("solicitacoes");
});

renderizarAgenda();
renderizarSolicitacoes();