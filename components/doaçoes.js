document.addEventListener("DOMContentLoaded", () => {
    const idsObrigatorios = ["formulario-doacao", "cpf", "nome", "email", "telefone", "valor"];
    const problemas = [];
    idsObrigatorios.forEach((id) => {
        const qtd = document.querySelectorAll("#" + id).length;
        if (qtd === 0) problemas.push(`falta o elemento com id="${id}"`);
        if (qtd > 1) problemas.push(`o id="${id}" aparece ${qtd} vezes (ids duplicados)`);
    });
    if (problemas.length) {
        console.error("doacoes.js: o HTML está desatualizado ->\n- " + problemas.join("\n- "));
        alert("O HTML da página está diferente do esperado. Substitua o doacoes.html pela versão nova.\n\nDetalhes no console (F12).");
        return;
    }

    const form = document.getElementById("formulario-doacao");
    const cpf = document.getElementById("cpf");
    const nome = document.getElementById("nome");
    const email = document.getElementById("email");
    const telefone = document.getElementById("telefone");
    const valor = document.getElementById("valor");

    [cpf, telefone].forEach((el) => el.removeAttribute("pattern"));
    cpf.maxLength = 18;
    telefone.maxLength = 15;
    cpf.type = "text";

    const somenteNumeros = (v) => v.replace(/\D/g, "");

    function mascaraCpfCnpj(v) {
        v = somenteNumeros(v).slice(0, 14);
        if (v.length <= 11) {
            return v
                .replace(/(\d{3})(\d)/, "$1.$2")
                .replace(/(\d{3})(\d)/, "$1.$2")
                .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
        }
        return v
            .replace(/^(\d{2})(\d)/, "$1.$2")
            .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
            .replace(/\.(\d{3})(\d)/, ".$1/$2")
            .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
    }

    function mascaraTelefone(v) {
        v = somenteNumeros(v).slice(0, 11);
        if (v.length > 10) return v.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
        if (v.length > 6) return v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, "($1) $2-$3");
        if (v.length > 2) return v.replace(/^(\d{2})(\d{0,5})$/, "($1) $2");
        return v;
    }

    function mascaraValor(v) {
        v = somenteNumeros(v);
        if (!v) return "";
        v = (parseInt(v, 10) / 100).toFixed(2).replace(".", ",");
        return v.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    cpf.addEventListener("input", () => (cpf.value = mascaraCpfCnpj(cpf.value)));
    telefone.addEventListener("input", () => (telefone.value = mascaraTelefone(telefone.value)));
    valor.addEventListener("input", () => (valor.value = mascaraValor(valor.value)));

    function cpfValido(c) {
        c = somenteNumeros(c);
        if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
        for (let t = 9; t < 11; t++) {
            let soma = 0;
            for (let i = 0; i < t; i++) soma += c[i] * (t + 1 - i);
            const dig = ((soma * 10) % 11) % 10;
            if (dig !== Number(c[t])) return false;
        }
        return true;
    }

    function cnpjValido(c) {
        c = somenteNumeros(c);
        if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
        const calc = (len) => {
            let soma = 0;
            let pos = len - 7;
            for (let i = 0; i < len; i++) {
                soma += c[i] * pos--;
                if (pos < 2) pos = 9;
            }
            const r = soma % 11;
            return r < 2 ? 0 : 11 - r;
        };
        return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
    }

    const valorNumerico = () => parseFloat(valor.value.replace(/\./g, "").replace(",", ".")) || 0;

    function mostrarErro(campo, mensagem) {
        const wrap = campo.closest(".campo");
        wrap.classList.toggle("invalido", Boolean(mensagem));
        wrap.querySelector(".erro").textContent = mensagem || "";
        campo.setAttribute("aria-invalid", mensagem ? "true" : "false");
    }

    function validar() {
        let primeiroInvalido = null;
        const checagens = [
            [cpf, () => {
                const n = somenteNumeros(cpf.value);
                if (!n) return "Informe seu CPF ou CNPJ.";
                if (n.length <= 11 ? !cpfValido(n) : !cnpjValido(n)) return "CPF ou CNPJ inválido.";
            }],
            [nome, () => {
                if (nome.value.trim().split(/\s+/).length < 2) return "Informe seu nome completo.";
            }],
            [email, () => {
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return "Informe um e-mail válido.";
            }],
            [telefone, () => {
                if (somenteNumeros(telefone.value).length < 10) return "Informe um telefone com DDD.";
            }],
            [valor, () => {
                if (valorNumerico() < 1) return "O valor mínimo da doação é R$ 1,00.";
            }],
        ];

        checagens.forEach(([campo, regra]) => {
            const msg = regra();
            mostrarErro(campo, msg);
            if (msg && !primeiroInvalido) primeiroInvalido = campo;
        });

        if (primeiroInvalido) primeiroInvalido.focus();
        return !primeiroInvalido;
    }

    [cpf, nome, email, telefone, valor].forEach((campo) =>
        campo.addEventListener("input", () => mostrarErro(campo, ""))
    );

    try {
        const salvo = JSON.parse(sessionStorage.getItem("doacao") || "null");
        if (salvo) {
            cpf.value = salvo.cpf || "";
            nome.value = salvo.nome || "";
            email.value = salvo.email || "";
            telefone.value = salvo.telefone || "";
            if (salvo.valor) valor.value = mascaraValor(String(Math.round(salvo.valor * 100)));
        }
    } catch (erro) {
        sessionStorage.removeItem("doacao");
    }

    const destinos = {
        pix: "doacoes-pix.html",
        boleto: "doacoes-boleto.html",
        cartao: "doacoes-cartao.html",
    };

    document.querySelectorAll(".metodo, .opcao-pagamento").forEach((botao) => {
        botao.addEventListener("click", () => {
            if (!validar()) return;

            try {
                sessionStorage.setItem("doacao", JSON.stringify({
                    cpf: cpf.value,
                    nome: nome.value.trim(),
                    email: email.value.trim(),
                    telefone: telefone.value,
                    valor: valorNumerico(),
                }));
            } catch (erro) {
                console.warn("sessionStorage indisponível; o valor segue pela URL.", erro);
            }

            window.location.href = destinos[botao.dataset.metodo] + "?valor=" + valorNumerico().toFixed(2);
        });
    });

    document.querySelectorAll("form").forEach((f) => f.addEventListener("submit", (e) => e.preventDefault()));
});
