const CONFIG = {
    linkCartao: "https://seu-link-de-pagamento.exemplo/doacao", 
};

const moeda = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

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

function iniciarCartao(dados) {
    let url;
    try {
        url = new URL(CONFIG.linkCartao);
    } catch (erro) {
        return; 
    }
    url.searchParams.set("valor", dados.valor.toFixed(2));
    url.searchParams.set("nome", dados.nome);
    url.searchParams.set("email", dados.email);

    const acao = document.getElementById("cartao-acao");
    desenharQr(document.getElementById("qr-cartao"), url.href);
    document.getElementById("link-cartao").href = url.href;

    document.querySelector(".aviso-pagamento").hidden = true;
    acao.hidden = false;

    if (CONFIG.linkCartao.includes("exemplo")) {
        avisoDemo(acao, "Modo de demonstração: o link de pagamento ainda não foi configurado.");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const dados = lerDados();
    if (!dados) {
        mostrarSemDados();
        return;
    }
    document.getElementById("valor-doacao").textContent = moeda(Number(dados.valor));
    iniciarCartao(dados);
});
