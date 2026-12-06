(() => {
  "use strict";

  const API = (window.ROCKLIFE_API_URL || "http://localhost:3000/api").replace(
    /\/$/,
    "",
  );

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

  document.addEventListener("DOMContentLoaded", iniciarPagamento);

  async function iniciarPagamento() {
    const parametros = new URLSearchParams(window.location.search);

    const checkout = lerJSON(STORAGE.checkout, {});

    const formaPagamento =
      parametros.get("formaPagamento") || checkout.formaPagamento || "";

    const parcelas = Number(
      parametros.get("parcelas") || checkout.parcelas || 1,
    );

    const botao = document.getElementById("btnEnviarPedido");

    const aviso = document.getElementById("avisoPagamento");

    let resumoAtual = null;

    function lerJSON(chave, padrao) {
      try {
        return JSON.parse(localStorage.getItem(chave) || "null") ?? padrao;
      } catch {
        return padrao;
      }
    }

    function definirTexto(id, valor) {
      const elemento = document.getElementById(id);

      if (elemento) {
        elemento.textContent = valor;
      }
    }

    function mostrarAviso(mensagem, erro = false) {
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

    async function chamarAPI(caminho, opcoes = {}) {
      const token = localStorage.getItem(STORAGE.token);

      const resposta = await fetch(`${API}${caminho}`, {
        ...opcoes,

        headers: {
          ...(opcoes.body
            ? {
                "Content-Type": "application/json",
              }
            : {}),

          ...(token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {}),

          ...(opcoes.headers || {}),
        },
      });

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro ao comunicar com o servidor.");
      }

      return dados;
    }

    function prepararResumo() {
      const painel = document.querySelector(".summary-panel");

      if (!painel) return;

      const linhas = [...painel.querySelectorAll(".summary-line")];

      const ids = ["subtotalPagamento", "fretePagamento", "descontoPagamento"];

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

      function criarLinha(id, titulo, valor) {
        if (document.getElementById(id)) return;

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

      criarLinha("cupomPagamento", "Cupom", "Nenhum");

      criarLinha("cepEntregaPagamento", "CEP de entrega", "Não informado");

      if (!document.getElementById("itensResumoPedido")) {
        const titulo = document.createElement("h4");

        titulo.textContent = "Produtos do pedido";

        const lista = document.createElement("div");

        lista.id = "itensResumoPedido";

        lista.className = "payment-summary-items";

        painel.prepend(lista);
        painel.prepend(titulo);
      }
    }

    function renderizarItens(itens) {
      const lista = document.getElementById("itensResumoPedido");

      if (!lista) return;

      lista.replaceChildren();

      if (!itens || itens.length === 0) {
        const mensagem = document.createElement("p");

        mensagem.textContent = "Nenhum produto encontrado.";

        lista.appendChild(mensagem);

        return;
      }

      for (const item of itens) {
        const artigo = document.createElement("article");

        artigo.className = "payment-order-item";

        const descricao = document.createElement("div");

        const nome = document.createElement("strong");

        nome.textContent = item.nome;

        const quantidade = document.createElement("span");

        quantidade.textContent = `Quantidade: ${item.quantidade}`;

        const preco = document.createElement("small");

        preco.textContent = `${moeda.format(Number(item.preco))} cada`;

        const total = document.createElement("strong");

        total.textContent = moeda.format(
          Number(item.preco) * Number(item.quantidade),
        );

        descricao.append(nome, quantidade, preco);

        artigo.append(descricao, total);

        lista.appendChild(artigo);
      }
    }

    function renderizarResumo(resumo) {
      resumoAtual = resumo;

      definirTexto(
        "subtotalPagamento",
        moeda.format(Number(resumo.subtotal || 0)),
      );

      definirTexto("fretePagamento", "A combinar");

      definirTexto(
        "descontoPagamento",
        `− ${moeda.format(Number(resumo.desconto || 0))}`,
      );

      definirTexto(
        "cupomPagamento",
        resumo.cupom?.codigo || checkout.codigoCupom || "Nenhum",
      );

      definirTexto(
        "totalPagamento",
        moeda.format(Number(resumo.totalSemFrete || 0)),
      );

      definirTexto(
        "cepEntregaPagamento",
        resumo.cep || checkout.cep || "Não informado",
      );

      renderizarItens(resumo.itens || []);
    }

    // PREPARAR RESUMO
    prepararResumo();

    // VERIFICAR FORMA DE PAGAMENTO
    const forma = formas[formaPagamento];

    if (!forma) {
      mostrarAviso(
        "Volte ao carrinho e selecione uma forma de pagamento.",
        true,
      );

      if (botao) botao.disabled = true;

      return;
    }

    definirTexto("iconePagamento", forma.icone);
    definirTexto("tituloFormaPagamento", forma.titulo);
    definirTexto("statusPagamento", "Selecionado");

    definirTexto("descricaoFormaPagamento", forma.descricao);

    definirTexto(
      "detalhePagamento",
      formaPagamento === "cartao-credito"
        ? `${parcelas} parcela(s)`
        : "Pagamento à vista.",
    );

    // MOSTRAR PAINEL CORRETO
    document.querySelectorAll(".payment-info-panel").forEach((painel) => {
      painel.hidden = painel.id !== forma.painel;
    });

    if (formaPagamento === "cartao-credito") {
      const resultado = document.getElementById("resultadoParcelamento");

      if (resultado) {
        resultado.hidden = false;
      }

      definirTexto(
        "quantidadeParcelas",
        `${parcelas} parcela(s) selecionada(s)`,
      );
    }

    // VERIFICAR LOGIN
    if (!localStorage.getItem(STORAGE.token)) {
      mostrarAviso("Entre na sua conta para continuar.", true);

      if (botao) botao.disabled = true;

      return;
    }

    if (
      formaPagamento === "cartao-credito" &&
      ![1, 2, 3, 6, 12].includes(parcelas)
    ) {
      mostrarAviso("Quantidade de parcelas inválida.", true);

      if (botao) botao.disabled = true;

      return;
    }

    // BUSCAR RESUMO NO BANCO
    try {
      const resposta = await chamarAPI("/pedidos/resumo", {
        method: "POST",

        body: JSON.stringify({
          codigoCupom: checkout.codigoCupom || "",

          cep: checkout.cep || "",
        }),
      });

      renderizarResumo(resposta.resumo);

      if (aviso) {
        aviso.hidden = true;
      }
    } catch (erro) {
      mostrarAviso(erro.message, true);

      if (botao) botao.disabled = true;

      return;
    }

    // REGISTRAR PEDIDO
    botao?.addEventListener("click", async () => {
      if (!resumoAtual || botao.disabled) return;

      const textoOriginal = botao.textContent;

      botao.disabled = true;

      botao.textContent = "Registrando pedido...";

      try {
        const resposta = await chamarAPI("/pedidos", {
          method: "POST",

          body: JSON.stringify({
            formaPagamento,

            parcelas: formaPagamento === "cartao-credito" ? parcelas : 1,

            codigoCupom: checkout.codigoCupom || "",

            cep: checkout.cep || "",
          }),
        });

        // LIMPAR CARRINHO APÓS REGISTRO
        localStorage.removeItem(STORAGE.carrinho);

        localStorage.removeItem(STORAGE.checkout);

        definirTexto("statusPagamento", "Pedido registrado");

        botao.hidden = true;

        mostrarAviso(
          `Pedido #${resposta.pedido.id_venda} registrado com sucesso. O frete será combinado. Nenhuma cobrança foi realizada nesta etapa.`,
        );
      } catch (erro) {
        mostrarAviso(erro.message, true);

        botao.disabled = false;

        botao.textContent = textoOriginal;
      }
    });
  }
})();
