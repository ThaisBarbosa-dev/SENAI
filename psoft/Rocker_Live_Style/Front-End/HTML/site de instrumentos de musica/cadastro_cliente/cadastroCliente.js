"use strict";

(() => {
  const API_BASE_URL = (
    window.ROCKLIFE_API_URL || "http://localhost:3000/api"
  ).replace(/\/$/, "");

  const STORAGE = {
    token: "rocklife_token",
    cliente: "rocklife_cliente",
    cart: "rocklife_carrinho_local",
    pending: "rocklife_item_pendente",
    notice: "rocklife_mensagem_loja",
  };

  const TEMPO_BLOQUEIO = 15 * 60;

  let bloqueadoAte = 0;
  let intervaloContagem = null;

  document.addEventListener("DOMContentLoaded", iniciarLogin);

  function iniciarLogin() {
    const form = document.getElementById("form-login");

    if (!form) return;

    const campoEmail = document.getElementById("usuario");
    const campoSenha = document.getElementById("senha");
    const botaoEnviar = form.querySelector('button[type="submit"]');

    const mensagem = criarAreaMensagem(form, "mensagem-login");

    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();

      if (Date.now() < bloqueadoAte) {
        atualizarContagem(mensagem, botaoEnviar);
        return;
      }

      ocultarMensagem(mensagem);

      if (!form.reportValidity()) return;

      const email = campoEmail?.value.trim().toLowerCase() || "";
      const senha = campoSenha?.value || "";

      if (!email || !senha) {
        mostrarMensagem(mensagem, "Informe seu e-mail e sua senha.");
        return;
      }

      const textoOriginal = botaoEnviar?.textContent || "Entrar na Conta";

      bloquearBotao(botaoEnviar, "Entrando...");

      let limiteAtingido = false;

      try {
        const resposta = await fetch(`${API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            senha,
          }),
        });

        const dados = await lerResposta(resposta);

        // =====================================
        // LIMITE DE TENTATIVAS EXCEDIDO
        // =====================================

        if (resposta.status === 429) {
          limiteAtingido = true;

          iniciarBloqueio(mensagem, botaoEnviar);

          return;
        }

        if (!resposta.ok) {
          throw new Error(
            dados.mensagem || "Não foi possível entrar na conta."
          );
        }

        if (!dados.token || !dados.cliente) {
          throw new Error(
            "O servidor não retornou os dados de acesso esperados."
          );
        }

        localStorage.setItem(STORAGE.token, dados.token);

        localStorage.setItem(
          STORAGE.cliente,
          JSON.stringify(dados.cliente)
        );

        adicionarProdutoPendenteAoCarrinho(dados.cliente);

        window.location.href = "../perfil/perfil.html";

      } catch (erro) {
        console.error("Erro no login RockLife:", erro);

        mostrarMensagem(mensagem, traduzirErro(erro));

      } finally {
        if (!limiteAtingido) {
          desbloquearBotao(botaoEnviar, textoOriginal);
        }
      }
    });
  }

  // =====================================
  // INICIAR BLOQUEIO
  // =====================================

  function iniciarBloqueio(mensagem, botao) {
    bloqueadoAte = Date.now() + TEMPO_BLOQUEIO * 1000;

    if (intervaloContagem) {
      clearInterval(intervaloContagem);
    }

    botao.disabled = true;

    atualizarContagem(mensagem, botao);

    intervaloContagem = setInterval(() => {
      atualizarContagem(mensagem, botao);
    }, 1000);
  }

  // =====================================
  // CONTAGEM REGRESSIVA
  // =====================================

  function atualizarContagem(mensagem, botao) {
    const restante = Math.max(
      0,
      Math.ceil((bloqueadoAte - Date.now()) / 1000)
    );

    if (restante <= 0) {
      clearInterval(intervaloContagem);

      intervaloContagem = null;
      bloqueadoAte = 0;

      botao.disabled = false;
      botao.textContent = "Entrar na Conta";

      mostrarMensagem(
        mensagem,
        "O período de espera terminou. Você já pode tentar novamente.",
        "sucesso"
      );

      return;
    }

    const minutos = Math.floor(restante / 60);
    const segundos = restante % 60;

    const tempo = `${String(minutos).padStart(2, "0")}:${String(
      segundos
    ).padStart(2, "0")}`;

    mostrarMensagem(
      mensagem,
      `Muitas tentativas de login! Aguarde ${tempo} antes de tentar novamente.`
    );

    botao.disabled = true;
    botao.textContent = `Aguarde ${tempo}`;
  }

  // =====================================
  // RECUPERAR PRODUTO PENDENTE
  // =====================================

  function adicionarProdutoPendenteAoCarrinho(cliente) {
    const produtoPendente = lerJSON(STORAGE.pending, null);

    if (produtoPendente && produtoPendente.id) {
      const carrinho = lerJSON(STORAGE.cart, []);

      const lista = Array.isArray(carrinho) ? carrinho : [];

      const existente = lista.find(
        (item) => item.id === produtoPendente.id
      );

      if (existente) {
        existente.quantidade =
          (Number(existente.quantidade) || 0) + 1;
      } else {
        lista.push(produtoPendente);
      }

      localStorage.setItem(STORAGE.cart, JSON.stringify(lista));

      localStorage.setItem(
        STORAGE.notice,
        `${produtoPendente.nome} foi adicionado ao carrinho. Bem-vindo(a), ${cliente.nome_cliente}!`
      );

      localStorage.removeItem(STORAGE.pending);

    } else {
      localStorage.setItem(
        STORAGE.notice,
        `Login realizado com sucesso. Bem-vindo(a), ${cliente.nome_cliente}!`
      );
    }
  }

  // =====================================
  // LOCALSTORAGE
  // =====================================

  function lerJSON(chave, padrao) {
    try {
      const valor = localStorage.getItem(chave);

      return valor ? JSON.parse(valor) : padrao;

    } catch {
      return padrao;
    }
  }

  // =====================================
  // RESPOSTA DA API
  // =====================================

  async function lerResposta(resposta) {
    try {
      return await resposta.json();

    } catch {
      return {};
    }
  }

  // =====================================
  // MENSAGENS
  // =====================================

  function criarAreaMensagem(form, id) {
    let elemento = document.getElementById(id);

    if (!elemento) {
      elemento = document.createElement("p");

      elemento.id = id;
      elemento.className = "auth-feedback";

      elemento.setAttribute("role", "alert");
      elemento.setAttribute("aria-live", "assertive");

      elemento.hidden = true;

      form.prepend(elemento);
    }

    return elemento;
  }

  function mostrarMensagem(elemento, texto, tipo = "erro") {
    elemento.textContent = texto;

    elemento.className = `auth-feedback auth-feedback--${tipo}`;

    elemento.hidden = false;
  }

  function ocultarMensagem(elemento) {
    elemento.hidden = true;
    elemento.textContent = "";
  }

  // =====================================
  // BOTÃO
  // =====================================

  function bloquearBotao(botao, texto) {
    if (!botao) return;

    botao.disabled = true;
    botao.textContent = texto;
  }

  function desbloquearBotao(botao, textoOriginal) {
    if (!botao) return;

    botao.disabled = false;
    botao.textContent = textoOriginal;
  }

  // =====================================
  // ERROS
  // =====================================

  function traduzirErro(erro) {
    if (erro instanceof TypeError) {
      return "Não foi possível conectar à API. Confira se o servidor Node.js está ligado.";
    }

    return erro.message || "Ocorreu um erro ao entrar na conta.";
  }

})();