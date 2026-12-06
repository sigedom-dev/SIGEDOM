const CONFIG = {
    banco: "001", 
    diasVencimento: 3,
    boletoSimulado: true,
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

function dvMod11(numeros) {
    let peso = 2, soma = 0;
    for (let i = numeros.length - 1; i >= 0; i--) {
        soma += Number(numeros[i]) * peso;
        peso = peso === 9 ? 2 : peso + 1;
    }
    const dv = 11 - (soma % 11);
    return dv === 0 || dv === 10 || dv === 11 ? 1 : dv;
}

function dvMod10(numeros) {
    let peso = 2, soma = 0;
    for (let i = numeros.length - 1; i >= 0; i--) {
        let p = Number(numeros[i]) * peso;
        if (p > 9) p = Math.floor(p / 10) + (p % 10);
        soma += p;
        peso = peso === 2 ? 1 : 2;
    }
    return (10 - (soma % 10)) % 10;
}

function fatorVencimento(data) {
    let dias = Math.floor((data - new Date(1997, 9, 7)) / 86400000);
    if (dias > 9999) dias = ((dias - 1000) % 9000) + 1000;
    return String(dias).padStart(4, "0");
}

function gerarBoleto(valor) {
    const venc = new Date();
    venc.setDate(venc.getDate() + CONFIG.diasVencimento);

    const fator = fatorVencimento(venc);
    const valorStr = String(Math.round(valor * 100)).padStart(10, "0");
    const campoLivre = String(Date.now()).padStart(25, "0").slice(-25);

    const semDv = CONFIG.banco + "9" + fator + valorStr + campoLivre; // 43 dígitos
    const dv = dvMod11(semDv);
    const codigoBarras = semDv.slice(0, 4) + dv + semDv.slice(4);     // 44 dígitos

    const c1 = CONFIG.banco + "9" + campoLivre.slice(0, 5);
    const c2 = campoLivre.slice(5, 15);
    const c3 = campoLivre.slice(15, 25);
    const linha =
        `${c1.slice(0, 5)}.${c1.slice(5)}${dvMod10(c1)} ` +
        `${c2.slice(0, 5)}.${c2.slice(5)}${dvMod10(c2)} ` +
        `${c3.slice(0, 5)}.${c3.slice(5)}${dvMod10(c3)} ` +
        `${dv} ${fator}${valorStr}`;

    return { codigoBarras, linha, vencimento: venc.toLocaleDateString("pt-BR") };
}

function svgBarrasITF(digitos) {
    const padroes = ["nnwwn", "wnnnw", "nwnnw", "wwnnn", "nnwnw", "wnwnn", "nwwnn", "nnnww", "wnnwn", "nwnwn"];
    const larg = (c) => (c === "w" ? 3 : 1);
    const seq = [];
    "nnnn".split("").forEach((c, i) => seq.push({ barra: i % 2 === 0, l: larg(c) })); // início
    for (let i = 0; i < digitos.length; i += 2) {
        const a = padroes[digitos[i]], b = padroes[digitos[i + 1]];
        for (let k = 0; k < 5; k++) {
            seq.push({ barra: true, l: larg(a[k]) });
            seq.push({ barra: false, l: larg(b[k]) });
        }
    }
    "wnn".split("").forEach((c, i) => seq.push({ barra: i % 2 === 0, l: larg(c) })); // fim

    let x = 0, retangulos = "";
    seq.forEach(({ barra, l }) => {
        if (barra) retangulos += `<rect x="${x}" y="0" width="${l}" height="100" fill="#000"/>`;
        x += l;
    });
    return `<svg viewBox="0 0 ${x} 100" preserveAspectRatio="none" role="img" aria-label="Código de barras do boleto">${retangulos}</svg>`;
}

function iniciarBoleto(dados) {
    const b = gerarBoleto(dados.valor);
    const resultado = document.getElementById("boleto-resultado");
    const campo = document.getElementById("linha-digitavel");
    const mensagem = document.getElementById("mensagem-boleto");

    document.getElementById("boleto-barras").innerHTML = svgBarrasITF(b.codigoBarras);
    document.getElementById("boleto-vencimento").textContent = b.vencimento;
    campo.value = b.linha;

    document.getElementById("copiar-linha").addEventListener("click", () =>
        copiar(b.linha.replace(/\D/g, ""), campo, mensagem)
    );

    document.querySelector(".boleto-placeholder").hidden = true;
    resultado.hidden = false;

    if (CONFIG.boletoSimulado) {
        avisoDemo(
            document.getElementById("boleto-barras"),
            "Boleto de demonstração: ele ainda não foi registrado em nenhum banco e não pode ser pago."
        );
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const dados = lerDados();
    if (!dados) {
        mostrarSemDados();
        return;
    }
    document.getElementById("valor-doacao").textContent = moeda(Number(dados.valor));
    iniciarBoleto(dados);
});
