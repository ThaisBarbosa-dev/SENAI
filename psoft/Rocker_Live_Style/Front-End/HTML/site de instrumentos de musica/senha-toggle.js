/* ==========================================
   ROCKLIFE STORE - MOSTRAR E OCULTAR SENHA
========================================== */

document.addEventListener("click", function (event) {
  const alvo = event.target;

  if (!(alvo instanceof Element)) {
    return;
  }

  // Identifica o botão do olho.
  const botao = alvo.closest("[data-toggle-password]");

  if (!botao) {
    return;
  }

  event.preventDefault();

  // Encontra o campo controlado pelo botão.
  const idCampo = botao.getAttribute("aria-controls");
  const campoSenha = document.getElementById(idCampo);

  if (!campoSenha) {
    console.error("Campo de senha não encontrado:", idCampo);
    return;
  }

  // Alterna entre senha escondida e visível.
  const mostrar = campoSenha.type === "password";

  campoSenha.type = mostrar ? "text" : "password";

  // Atualiza o botão e o ícone.
  botao.classList.toggle("is-visible", mostrar);

  // Atualiza a acessibilidade.
  botao.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");

  botao.setAttribute("aria-pressed", String(mostrar));

  // Mantém o foco no campo de senha.
  campoSenha.focus();
});
