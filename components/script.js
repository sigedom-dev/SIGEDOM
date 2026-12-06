"use strict";

const passwordInput = document.querySelector("#password");
const passwordToggle = document.querySelector("#password-toggle");
const loginButton = document.querySelector("#login-button");

// Mostra ou oculta a senha apenas na interface.
passwordToggle.addEventListener("click", () => {
  const isPasswordHidden = passwordInput.type === "password";
  passwordInput.type = isPasswordHidden ? "text" : "password";
  passwordToggle.setAttribute("aria-pressed", String(isPasswordHidden));
  passwordToggle.setAttribute(
    "aria-label",
    isPasswordHidden ? "Ocultar senha" : "Mostrar senha"
  );
});

// O botão é propositalmente independente dos campos: não valida,
// não envia e não armazena e-mail ou senha.
loginButton.addEventListener("click", () => {
  window.location.href = "../SIGEDOM/pages/calendario.html";
});

// O link de recuperação é apenas visual nesta versão conceitual.
document.querySelector("#forgot-link").addEventListener("click", (event) => {
  event.preventDefault();
});
