const CONFIG = {
    chavePix: "grupodommauricio@gmail.com",
    nomeRecebedor: "Grupo Cultural Dom Mauricio",
    cidade: "Quixada",
    minutosPix: 15,
};

const moeda = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const limpar = (t, max) =>
    t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().slice(0, max);

function lerDados() {
    try {
        const d = JSON.parse(sessionStorage.getItem("doacao") || "null");
        return d && Number(d.valor) >= 1 ? d : null;
    } catch (erro) {
        return null;
    }
}

function desenharQr(alvo, texto) {
    alvo.innerHTML = "";
    if (typeof QRCode === "undefined") {
        alvo.textContent = "Não foi possível carregar o QR Code. Verifique sua conexão.";
        return;
    }
    new QRCode(alvo, { text: texto, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
}

async function copiar(texto, campo, mensagem) {
    try {
        await navigator.clipboard.writeText(texto);
    } catch (erro) {
        campo.select();
        document.execCommand("copy");
    }
    mensagem.textContent = "Código copiado!";
    setTimeout(() => (mensagem.textContent = ""), 2500);
}

function avisoDemo(depoisDe, texto) {
    const p = document.createElement("p");
    p.className = "aviso-demo";
    p.setAttribute("role", "note");
    p.textContent = texto;
    depoisDe.insertAdjacentElement("afterend", p);
}

function mostrarSemDados() {
    const main = document.getElementById("conteudo-principal");
    const aviso = document.createElement("div");
    aviso.className = "aviso-sem-dados";
    aviso.setAttribute("role", "alert");
    aviso.innerHTML =
        "<strong>Não encontramos os dados da sua doação.</strong> " +
        'Preencha seus dados e o valor na <a href="doacoes.html">página de doações</a> para continuar.';
    main.prepend(aviso);
    document.querySelectorAll("#copiar-cod, #copiar-linha").forEach((b) => (b.disabled = true));
}

function campoEmv(id, conteudo) {
    return id + String(conteudo.length).padStart(2, "0") + conteudo;
}

function crc16(texto) {
    let crc = 0xffff;
    for (let i = 0; i < texto.length; i++) {
        crc ^= texto.charCodeAt(i) << 8;
        for (let b = 0; b < 8; b++) {
            crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
}

function gerarPayloadPix(valor) {
    const conta = campoEmv("00", "br.gov.bcb.pix") + campoEmv("01", CONFIG.chavePix);
    const base =
        campoEmv("00", "01") +
        campoEmv("26", conta) +
        campoEmv("52", "0000") +
        campoEmv("53", "986") +
        campoEmv("54", valor.toFixed(2)) +
        campoEmv("58", "BR") +
        campoEmv("59", limpar(CONFIG.nomeRecebedor, 25)) +
        campoEmv("60", limpar(CONFIG.cidade, 15)) +
        campoEmv("62", campoEmv("05", "DOACAO")) +
        "6304";
    return base + crc16(base);
}

function iniciarPix(dados) {
    const payload = gerarPayloadPix(dados.valor);
    const qr = document.getElementById("pix-qr");
    const campo = document.getElementById("codigo-pix");
    const botao = document.getElementById("copiar-cod");
    const mensagem = document.getElementById("mensagem-pix");
    const tempo = document.getElementById("tempo-restante");

    desenharQr(qr, payload);
    campo.value = payload;
    botao.disabled = false;
    botao.addEventListener("click", () => copiar(payload, campo, mensagem));

    if (CONFIG.chavePix.includes("exemplo")) {
        avisoDemo(
            document.querySelector(".painel-pix"),
            "Modo de demonstração: a chave Pix ainda não foi configurada, então este código não leva a pagamento real."
        );
    }

    const fim = Date.now() + CONFIG.minutosPix * 60000;
    const atualizar = () => {
        const resta = Math.max(0, Math.round((fim - Date.now()) / 1000));
        tempo.textContent = String(Math.floor(resta / 60)).padStart(2, "0") + ":" + String(resta % 60).padStart(2, "0");
        if (resta === 0) {
            clearInterval(intervalo);
            qr.innerHTML = "Código expirado.";
            campo.value = "";
            botao.disabled = true;
            mensagem.innerHTML = 'O tempo acabou. <a href="doacoes.html">Volte e gere um novo código.</a>';
        }
    };
    const intervalo = setInterval(atualizar, 1000);
    atualizar();
}

document.addEventListener("DOMContentLoaded", () => {
    const dados = lerDados();
    if (!dados) {
        mostrarSemDados();
        return;
    }
    document.getElementById("valor-doacao").textContent = moeda(Number(dados.valor));
    iniciarPix(dados);
});
