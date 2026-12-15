
(() => {
  "use strict";

  // ==========================================
  // CONFIGURAÇÕES
  // ==========================================

  const API = (
    window.ROCKLIFE_API_URL || "http://localhost:3000/api"
  ).replace(/\/$/, "");

  const STORAGE = {
    token: "rocklife_token",
    carrinho: "rocklife_carrinho_local",
    checkout: "rocklife_checkout",
  };

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const formas = {
    pix: {
      titulo: "Pix",
      icone: "💠",
      painel: "detalhesPix",
      descricao: "Pagamento à vista via Pix.",
    },

    "cartao-credito": {
      titulo: "Cartão de crédito",
      icone: "💳",
      painel: "detalhesCredito",
      descricao: "Pagamento com cartão de crédito.",
    },

    "cartao-debito": {
      titulo: "Cartão de débito",
      icone: "💳",
      painel: "detalhesDebito",
      descricao: "Pagamento à vista no cartão de débito.",
    },
  };

  const PARCELAS_PERMITIDAS = [1, 2, 3, 6, 12];

  let resumoAtual = null;
  let checkout = {};

  let processando = false;

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  document.addEventListener("DOMContentLoaded", iniciarPagamento);

  async function iniciarPagamento() {
    checkout = lerJSON(STORAGE.checkout, {});

    prepararResumo();

    configurarFormaPagamento();

    configurarBotao();

    await carregarResumo();
  }

  // ==========================================
  // LOCAL STORAGE
  // ==========================================

  function lerJSON(chave, padrao = {}) {
    try {
      return JSON.parse(localStorage.getItem(chave) || "null") ?? padrao;
    } catch {
      return padrao;
    }
  }

  function salvarJSON(chave, valor) {
    localStorage.setItem(chave, JSON.stringify(valor));
  }

  // ==========================================
  // ELEMENTOS
  // ==========================================

  function elemento(id) {
    return document.getElementById(id);
  }

  function definirTexto(id, texto) {
    const campo = elemento(id);

    if (campo) {
      campo.textContent = texto;
    }
  }

  function mostrarAviso(mensagem, erro = false) {
    const aviso = elemento("avisoPagamento");

    if (!aviso) return;

    aviso.hidden = false;

    const titulo = aviso.querySelector("strong");
    const texto = aviso.querySelector("p");

    if (titulo) {
      titulo.textContent = erro
        ? "Não foi possível continuar."
        : "Pedido registrado.";
    }

    if (texto) {
      texto.textContent = mensagem;
    }
  }

  function ocultarAviso() {
    const aviso = elemento("avisoPagamento");

    if (aviso) {
      aviso.hidden = true;
    }
  }

  // ==========================================
  // COMUNICAÇÃO COM A API
  // ==========================================

  async function chamarAPI(caminho, opcoes = {}) {
    const token = localStorage.getItem(STORAGE.token);

    const headers = {
      ...(opcoes.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...(opcoes.headers || {}),
    };

    let resposta;

    try {
      resposta = await fetch(`${API}${caminho}`, {
        ...opcoes,
        headers,
      });
    } catch {
      throw new Error(
        "Não foi possível conectar ao servidor. Verifique se o backend está funcionando."
      );
    }

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem || "Erro ao comunicar com o servidor."
      );
    }

    return dados;
  }

  // ==========================================
  // RESUMO VISUAL
  // ==========================================

  function prepararResumo() {
    const painel = document.querySelector(".summary-panel");

    if (!painel) return;

    const linhas = [...painel.querySelectorAll(".summary-line")];

    const ids = [
      "subtotalPagamento",
      "fretePagamento",
      "descontoPagamento",
    ];

    linhas.forEach((linha, indice) => {
      const valor = linha.querySelector("strong");

      if (valor && ids[indice]) {
        valor.id = ids[indice];
      }
    });

    const total = painel.querySelector(".total-line strong");

    if (total) {
      total.id = "totalPagamento";
    }

    criarLinhaResumo("cupomPagamento", "Cupom", "Nenhum");

    criarLinhaResumo(
      "cepEntregaPagamento",
      "CEP de entrega",
      "Não informado"
    );

    if (!elemento("itensResumoPedido")) {
      const titulo = document.createElement("h4");

      titulo.textContent = "Produtos do pedido";

      const lista = document.createElement("div");

      lista.id = "itensResumoPedido";

      lista.className = "payment-summary-items";

      painel.prepend(lista);
      painel.prepend(titulo);
    }
  }

  function criarLinhaResumo(id, titulo, valor) {
    if (elemento(id)) return;

    const painel = document.querySelector(".summary-panel");

    if (!painel) return;

    const linha = document.createElement("div");

    linha.className = "summary-line";

    const nome = document.createElement("span");

    nome.textContent = titulo;

    const resultado = document.createElement("strong");

    resultado.id = id;

    resultado.textContent = valor;

    linha.append(nome, resultado);

    painel.appendChild(linha);
  }

  // ==========================================
  // RENDERIZAR PRODUTOS
  // ==========================================

  function renderizarItens(itens) {
    const lista = elemento("itensResumoPedido");

    if (!lista) return;

    lista.replaceChildren();

    if (!Array.isArray(itens) || itens.length === 0) {
      const mensagem = document.createElement("p");

      mensagem.textContent = "Nenhum produto encontrado.";

      lista.appendChild(mensagem);

      return;
    }

    itens.forEach((item) => {
      const artigo = document.createElement("article");

      artigo.className = "payment-order-item";

      const descricao = document.createElement("div");

      const nome = document.createElement("strong");

      nome.textContent = item.nome_produto || "Produto";

      const quantidade = document.createElement("span");

      quantidade.textContent = `Quantidade: ${item.quantidade}`;

      const preco = document.createElement("small");

      preco.textContent = `${moeda.format(Number(item.preco))} cada`;

      const total = document.createElement("strong");

      total.textContent = moeda.format(
        Number(item.preco) * Number(item.quantidade)
      );

      descricao.append(nome, quantidade, preco);

      artigo.append(descricao, total);

      lista.appendChild(artigo);
    });
  }

  // ==========================================
  // RENDERIZAR RESUMO FINANCEIRO
  // ==========================================

  function renderizarResumo(resumo) {
    if (!resumo || !Array.isArray(resumo.itens)) {
      throw new Error("O servidor retornou um resumo inválido.");
    }

    resumoAtual = resumo;

    definirTexto(
      "subtotalPagamento",
      moeda.format(Number(resumo.subtotal || 0))
    );

    definirTexto(
      "descontoPagamento",
      `− ${moeda.format(Number(resumo.desconto || 0))}`
    );

    definirTexto(
      "fretePagamento",
      resumo.frete === null || resumo.frete === undefined
        ? "A calcular"
        : moeda.format(Number(resumo.frete))
    );

    definirTexto(
      "totalPagamento",
      moeda.format(Number(resumo.total || 0))
    );

    definirTexto(
      "cupomPagamento",
      checkout.codigoCupom || "Nenhum"
    );

    definirTexto(
      "cepEntregaPagamento",
      checkout.cep || "Não informado"
    );

    renderizarItens(resumo.itens);
  }

  // ==========================================
  // FORMA DE PAGAMENTO
  // ==========================================

  function configurarFormaPagamento() {
    const parametros = new URLSearchParams(window.location.search);

    const formaPagamento =
      parametros.get("formaPagamento") ||
      checkout.formaPagamento ||
      "";

    const parcelas = Number(
      parametros.get("parcelas") ||
      checkout.parcelas ||
      1
    );

    checkout.formaPagamento = formaPagamento;
    checkout.parcelas = parcelas;

    salvarJSON(STORAGE.checkout, checkout);

    const forma = formas[formaPagamento];

    if (!forma) {
      mostrarAviso(
        "Volte ao carrinho e selecione uma forma de pagamento.",
        true
      );

      desabilitarBotao();

      return false;
    }

    definirTexto("iconePagamento", forma.icone);

    definirTexto("tituloFormaPagamento", forma.titulo);

    definirTexto("statusPagamento", "Selecionado");

    definirTexto("descricaoFormaPagamento", forma.descricao);

    definirTexto(
      "detalhePagamento",
      formaPagamento === "cartao-credito"
        ? `${parcelas} parcela(s)`
        : "Pagamento à vista."
    );

    document.querySelectorAll(".payment-info-panel").forEach((painel) => {
      painel.hidden = painel.id !== forma.painel;
    });

    if (formaPagamento === "cartao-credito") {
      if (!PARCELAS_PERMITIDAS.includes(parcelas)) {
        mostrarAviso("Quantidade de parcelas inválida.", true);

        desabilitarBotao();

        return false;
      }

      const resultado = elemento("resultadoParcelamento");

      if (resultado) {
        resultado.hidden = false;
      }

      definirTexto(
        "quantidadeParcelas",
        `${parcelas} parcela(s) selecionada(s)`
      );
    }

    return true;
  }

  // ==========================================
  // CARREGAR RESUMO DO BACKEND
  // ==========================================

  async function carregarResumo() {
    const token = localStorage.getItem(STORAGE.token);

    if (!token) {
      mostrarAviso("Entre na sua conta para continuar.", true);

      desabilitarBotao();

      return;
    }

    if (!checkout.formaPagamento) {
      desabilitarBotao();

      return;
    }

    const botao = elemento("btnEnviarPedido");

    if (botao) {
      botao.disabled = true;
      botao.textContent = "Carregando pedido...";
    }

    try {
      const resposta = await chamarAPI("/pedidos/resumo", {
        method: "POST",

        body: JSON.stringify({
          codigoCupom: checkout.codigoCupom || "",
        }),
      });

      renderizarResumo(resposta.resumo);

      if (!resumoAtual.itens.length) {
        throw new Error("Seu carrinho está vazio.");
      }

      ocultarAviso();

      if (botao) {
        botao.disabled = false;

        botao.innerHTML =
          'Confirmar e enviar pedido <span aria-hidden="true">→</span>';
      }
    } catch (erro) {
      mostrarAviso(erro.message, true);

      desabilitarBotao();
    }
  }

  // ==========================================
  // VALIDAR DADOS DO CHECKOUT
  // ==========================================

  function validarCheckout() {
    if (!resumoAtual || !resumoAtual.itens?.length) {
      throw new Error("Não existem produtos para finalizar.");
    }

    if (!checkout.formaPagamento) {
      throw new Error("Selecione uma forma de pagamento.");
    }

    if (
      checkout.formaPagamento === "cartao-credito" &&
      !PARCELAS_PERMITIDAS.includes(Number(checkout.parcelas))
    ) {
      throw new Error("Selecione uma quantidade válida de parcelas.");
    }

    if (!checkout.idLogistica) {
      throw new Error(
        "Selecione uma modalidade de entrega no carrinho."
      );
    }

    return true;
  }

  // ==========================================
  // REGISTRAR PEDIDO
  // ==========================================

  function configurarBotao() {
    const botao = elemento("btnEnviarPedido");

    if (!botao) return;

    botao.addEventListener("click", registrarPedido);
  }

  async function registrarPedido() {
    const botao = elemento("btnEnviarPedido");

    if (processando || !botao) return;

    try {
      validarCheckout();

      processando = true;

      const textoOriginal = botao.textContent;

      botao.disabled = true;

      botao.textContent = "Registrando pedido...";

      ocultarAviso();

      const resposta = await chamarAPI("/pedidos", {
        method: "POST",

        body: JSON.stringify({
          formaPagamento: checkout.formaPagamento,

          parcelas:
            checkout.formaPagamento === "cartao-credito"
              ? Number(checkout.parcelas)
              : 1,

          codigoCupom: checkout.codigoCupom || "",

          cep: checkout.cep || "",

          id_logistica: Number(checkout.idLogistica),
        }),
      });

      if (!resposta.pedido?.id_venda) {
        throw new Error(
          "O servidor não confirmou o registro do pedido."
        );
      }

      // O backend já limpa o carrinho no MySQL.
      localStorage.removeItem(STORAGE.carrinho);

      localStorage.removeItem(STORAGE.checkout);

      definirTexto("statusPagamento", "Pedido registrado");

      botao.hidden = true;

      mostrarAviso(
        `Pedido #${resposta.pedido.id_venda} registrado com sucesso. ` +
        `Total: ${moeda.format(Number(resposta.pedido.total))}. ` +
        `Status do pagamento: ${resposta.pedido.status_pagamento}. ` +
        `O pagamento ainda precisa ser confirmado pelo provedor.`
      );

    } catch (erro) {
      mostrarAviso(erro.message, true);

      botao.disabled = false;

    } finally {
      processando = false;
    }
  }

  // ==========================================
  // DESABILITAR BOTÃO
  // ==========================================

  function desabilitarBotao() {
    const botao = elemento("btnEnviarPedido");

    if (botao) {
      botao.disabled = true;
    }
  }

})();
