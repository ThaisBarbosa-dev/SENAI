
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
    cart: "rocklife_carrinho_local",
    checkout: "rocklife_checkout",
  };

  const money = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  document.addEventListener("DOMContentLoaded", iniciarCarrinho);

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  async function iniciarCarrinho() {
    const elemento = {
      lista: document.getElementById("listaCarrinho"),
      vazio: document.getElementById("carrinhoVazio"),
      aviso: document.getElementById("avisoCarrinho"),
      avisoCupom: document.getElementById("avisoCupom"),
      avisoEntrega: document.getElementById("avisoEntrega"),

      cupom: document.getElementById("coupon"),
      botaoCupom: document.getElementById("btnAplicarCupom"),

      cep: document.getElementById("cep"),
      tipoEntrega: document.getElementById("tipoEntrega"),
      grupoCep: document.getElementById("grupoCepEntrega"),
      botaoCep: document.getElementById("btnConsultarFrete"),

      botaoRevisar: document.getElementById("btnRevisarPedido"),

      formulario: document.getElementById("formPagamento"),
    };

    if (!elemento.lista || !elemento.botaoRevisar) {
      console.error("Elementos necessários do carrinho não encontrados.");
      return;
    }

    let itens = lerJSON(STORAGE.cart, []);
    let checkout = lerJSON(STORAGE.checkout, {});

    if (!Array.isArray(itens)) itens = [];

    let produtosBanco = [];

    let codigoCupom = String(checkout.codigoCupom || "")
      .trim()
      .toUpperCase();

    let prontoNoServidor = false;
    let resumoAtual = null;
    let processando = false;

    if (elemento.cupom) {
      elemento.cupom.value = codigoCupom;
    }

    if (elemento.cep && checkout.cep) {
      elemento.cep.value = formatarCep(checkout.cep);
    }

    if (elemento.tipoEntrega && checkout.idLogistica) {
      elemento.tipoEntrega.value = String(checkout.idLogistica);
    }

    // ==========================================
    // LOCAL STORAGE
    // ==========================================

    function lerJSON(chave, padrao) {
      try {
        const valor = JSON.parse(localStorage.getItem(chave));

        return valor === null ? padrao : valor;
      } catch {
        return padrao;
      }
    }

    function salvarJSON(chave, valor) {
      localStorage.setItem(chave, JSON.stringify(valor));
    }

    function salvarCarrinho() {
      salvarJSON(STORAGE.cart, itens);
    }

    // ==========================================
    // MENSAGENS
    // ==========================================

    function mostrarMensagem(elementoMensagem, mensagem, erro = false) {
      if (!elementoMensagem) return;

      elementoMensagem.textContent = mensagem;

      elementoMensagem.classList.toggle("feedback-erro", erro);
      elementoMensagem.classList.toggle("feedback-sucesso", !erro);
    }

    function definirTexto(id, texto) {
      const elementoTexto = document.getElementById(id);

      if (elementoTexto) {
        elementoTexto.textContent = texto;
      }
    }

    // ==========================================
    // SEGURANÇA E FORMATAÇÃO
    // ==========================================

    function escaparHTML(valor) {
      return String(valor ?? "").replace(
        /[&<>"']/g,
        (caractere) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[caractere],
      );
    }

    function imagemSegura(valor) {
      if (!valor) return "";

      try {
        const url = new URL(valor, window.location.href);

        if (!["http:", "https:"].includes(url.protocol)) {
          return "";
        }

        return url.href;
      } catch {
        return "";
      }
    }

    function normalizarNome(valor) {
      return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    }

    function limparCep(valor) {
      return String(valor || "")
        .replace(/\D/g, "")
        .slice(0, 8);
    }

    function formatarCep(valor) {
      const cep = limparCep(valor);

      return cep.length > 5
        ? `${cep.slice(0, 5)}-${cep.slice(5)}`
        : cep;
    }

    // ==========================================
    // COMUNICAÇÃO COM A API
    // ==========================================

    async function chamarAPI(caminho, opcoes = {}) {
      const token = localStorage.getItem(STORAGE.token);

      const resposta = await fetch(`${API}${caminho}`, {
        ...opcoes,

        headers: {
          ...(opcoes.body
            ? { "Content-Type": "application/json" }
            : {}),

          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),

          ...(opcoes.headers || {}),
        },
      });

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        const erro = new Error(
          dados.mensagem ||
          `Erro na comunicação com o servidor (${resposta.status}).`,
        );

        erro.status = resposta.status;

        throw erro;
      }

      return dados;
    }

    function extrairLista(resposta, nome) {
      if (Array.isArray(resposta)) {
        return resposta;
      }

      if (Array.isArray(resposta?.dados)) {
        return resposta.dados;
      }

      if (Array.isArray(resposta?.dados?.[nome])) {
        return resposta.dados[nome];
      }

      if (Array.isArray(resposta?.[nome])) {
        return resposta[nome];
      }

      throw new Error(
        `A API não retornou uma lista válida de ${nome}.`,
      );
    }

    // ==========================================
    // IDENTIFICAÇÃO DOS PRODUTOS
    // ==========================================

    function idProduto(item) {
      return Number(
        item.id_produto ??
        item.idProduto ??
        item.produto_id ??
        item.id,
      );
    }

    function mesmaIdentidadeProduto(primeiro, segundo) {
      const idPrimeiro = idProduto(primeiro);
      const idSegundo = idProduto(segundo);

      if (
        Number.isInteger(idPrimeiro) &&
        idPrimeiro > 0 &&
        Number.isInteger(idSegundo) &&
        idSegundo > 0
      ) {
        return idPrimeiro === idSegundo;
      }

      const nomePrimeiro = normalizarNome(
        primeiro.nome || primeiro.nome_produto,
      );

      const nomeSegundo = normalizarNome(
        segundo.nome || segundo.nome_produto,
      );

      if (nomePrimeiro && nomeSegundo) {
        return nomePrimeiro === nomeSegundo;
      }

      return String(primeiro.id ?? "") === String(segundo.id ?? "");
    }

    function normalizarItemBanco(itemBanco) {
      const id = Number(
        itemBanco.id_produto ??
        itemBanco.idProduto ??
        itemBanco.id,
      );

      const idCarrinho = Number(
        itemBanco.id_carrinho ??
        itemBanco.idCarrinho ??
        itemBanco.id_item_carrinho ??
        0,
      );

      return {
        id,
        id_produto: id,
        id_carrinho: idCarrinho,

        nome:
          itemBanco.nome_produto ||
          itemBanco.nome ||
          "Produto",

        preco: Number(itemBanco.preco || 0),

        quantidade: Math.max(
          1,
          Number(itemBanco.quantidade) || 1,
        ),

        categoria:
          itemBanco.nome_categoria ||
          itemBanco.categoria ||
          "Produto",

        imagem:
          itemBanco.imagem ||
          itemBanco.imagem_produto ||
          "",

        descricao:
          itemBanco.descricao ||
          "",
      };
    }

    function localizarProdutoBanco(item) {
      const id = idProduto(item);

      let produto = produtosBanco.find(
        (registro) =>
          Number(registro.id_produto || registro.id) === id,
      );

      if (!produto && item.nome) {
        const nome = normalizarNome(item.nome);

        produto = produtosBanco.find(
          (registro) =>
            normalizarNome(
              registro.nome_produto || registro.nome,
            ) === nome,
        );
      }

      return produto;
    }

    // ==========================================
    // CHECKOUT
    // ==========================================

    function salvarCheckout(extra = {}) {
      const idLogistica = elemento.tipoEntrega
        ? Number(elemento.tipoEntrega.value) || null
        : Number(checkout.idLogistica) || null;

      const cepInformado = Object.prototype.hasOwnProperty.call(extra, "cep")
        ? extra.cep
        : elemento.cep?.value ?? checkout.cep ?? "";

      checkout = {
        ...checkout,
        ...extra,
        codigoCupom,
        idLogistica,
        cep: idLogistica === 2 ? "" : limparCep(cepInformado),
      };

      salvarJSON(STORAGE.checkout, checkout);
    }

    function atualizarCamposEntrega() {
      const idLogistica = Number(elemento.tipoEntrega?.value || 0);
      const retiradaNaLoja = idLogistica === 2;

      if (elemento.grupoCep) {
        elemento.grupoCep.hidden = retiradaNaLoja;
      }

      if (elemento.cep) {
        elemento.cep.disabled = retiradaNaLoja;
      }

      if (elemento.botaoCep) {
        elemento.botaoCep.disabled = retiradaNaLoja;
      }
    }

    // ==========================================
    // RESUMO LOCAL
    // ==========================================

    function calcularResumoLocal() {
      const subtotal = itens.reduce((total, item) => {
        return (
          total +
          Number(item.preco || 0) *
          Number(item.quantidade || 1)
        );
      }, 0);

      return {
        subtotal,
        desconto: 0,
        totalSemFrete: subtotal,
        itens,
      };
    }

    // ==========================================
    // EXIBIR RESUMO
    // ==========================================

    function mostrarResumo(resumo) {
      if (!resumo) return;

      resumoAtual = resumo;

      const subtotal = Number(resumo.subtotal || 0);
      const desconto = Number(resumo.desconto || 0);

      const freteInformado =
        resumo.frete !== null && resumo.frete !== undefined;

      const frete = freteInformado ? Number(resumo.frete) : null;

      const total = Number(
        resumo.total ??
        resumo.totalSemFrete ??
        subtotal - desconto + (frete || 0),
      );

      const textoFrete = freteInformado
        ? money.format(frete)
        : Number(resumo.id_logistica || 0) > 0
          ? "Informe o CEP"
          : "Selecione a modalidade";

      definirTexto("subtotalCarrinho", money.format(subtotal));

      definirTexto(
        "descontoCarrinho",
        `− ${money.format(desconto)}`,
      );

      definirTexto("freteCarrinho", textoFrete);

      definirTexto("freteResumoCarrinho", textoFrete);

      definirTexto("taxasCarrinho", "Conforme operadora");

      definirTexto("totalCarrinho", money.format(total));
    }

    // ==========================================
    // RENDERIZAR PRODUTOS
    // ==========================================

    function renderizarItens() {
      elemento.lista.replaceChildren();

      if (elemento.vazio) {
        elemento.vazio.hidden = itens.length > 0;
      }

      if (!itens.length) {
        mostrarResumo(calcularResumoLocal());
        return;
      }

      for (const item of itens) {
        const quantidade = Math.max(
          1,
          Number(item.quantidade) || 1,
        );

        const preco = Number(item.preco) || 0;

        const artigo = document.createElement("article");

        artigo.className = "cart-item";

        artigo.dataset.productId = String(idProduto(item));

        const imagem = imagemSegura(item.imagem);

        artigo.innerHTML = `
                    <div class="product-thumb" aria-hidden="true">
                        ${imagem
            ? `<img src="${escaparHTML(imagem)}" alt="" loading="lazy">`
            : "🎸"
          }
                    </div>

                    <div class="product-info">

                        <span class="product-category">
                            ${escaparHTML(item.categoria || "PRODUTO ROCKLIFE")}
                        </span>

                        <h4>${escaparHTML(item.nome || "Produto")}</h4>

                        <p>${escaparHTML(item.descricao || "")}</p>

                        <div class="cart-item-actions">

                            <button
                                type="button"
                                class="quantity-button"
                                data-action="decrease"
                                aria-label="Diminuir quantidade de ${escaparHTML(item.nome || "produto")}"
                                ${quantidade <= 1 ? "disabled" : ""}
                            >−</button>

                            <span class="quantity">
                                Quantidade: ${quantidade}
                            </span>

                            <button
                                type="button"
                                class="quantity-button"
                                data-action="increase"
                                aria-label="Aumentar quantidade de ${escaparHTML(item.nome || "produto")}"
                                ${quantidade >= 99 ? "disabled" : ""}
                            >+</button>

                            <button
                                type="button"
                                class="remove-item"
                                data-action="remove"
                                aria-label="Remover ${escaparHTML(item.nome || "produto")} do carrinho"
                            >Remover</button>

                        </div>
                    </div>

                    <div class="product-price">

                        <span>Preço unitário</span>

                        <strong>${money.format(preco)}</strong>

                        <small>
                            Total: ${money.format(preco * quantidade)}
                        </small>

                    </div>
                `;

        artigo.addEventListener("click", async (evento) => {
          const alvo = evento.target;

          if (!(alvo instanceof Element)) return;

          const botao = alvo.closest("button[data-action]");

          if (!botao) return;

          await alterarItem(item, botao);
        });

        elemento.lista.appendChild(artigo);
      }
    }

    // ==========================================
    // ALTERAR QUANTIDADE E REMOVER
    // ==========================================

    async function alterarItem(item, botao) {
      if (botao.disabled) return;

      botao.disabled = true;

      const acao = botao.dataset.action;

      const produtoId = idProduto(item);

      const atual = itens.find((registro) =>
        mesmaIdentidadeProduto(registro, item),
      );

      if (!atual) {
        botao.disabled = false;
        return;
      }

      let novaQuantidade = Number(atual.quantidade) || 1;

      if (acao === "increase") novaQuantidade++;

      if (acao === "decrease") novaQuantidade--;

      novaQuantidade = Math.max(
        1,
        Math.min(99, novaQuantidade),
      );

      try {
        if (prontoNoServidor) {
          // A API identifica o produto pelo id_produto, não pelo id_carrinho.
          if (!Number.isInteger(produtoId) || produtoId <= 0) {
            throw new Error("Não foi possível identificar o produto no servidor.");
          }

          if (acao === "remove") {
            await chamarAPI(`/carrinho/${produtoId}`, {
              method: "DELETE",
            });
          } else {
            await chamarAPI(`/carrinho/${produtoId}`, {
              method: "PUT",
              body: JSON.stringify({ quantidade: novaQuantidade }),
            });
          }
        }

        if (acao === "remove") {
          itens = itens.filter(
            (registro) => !mesmaIdentidadeProduto(registro, atual),
          );
        } else {
          atual.quantidade = novaQuantidade;
        }

        salvarCarrinho();

        renderizarItens();

        if (prontoNoServidor && itens.length) {
          await atualizarResumo(false);
        } else {
          mostrarResumo(calcularResumoLocal());
        }

        mostrarMensagem(
          elemento.aviso,
          "Carrinho atualizado.",
        );
      } catch (erro) {
        if (erro.status === 401) {
          prontoNoServidor = false;
        }

        mostrarMensagem(
          elemento.aviso,
          erro.message,
          true,
        );
      } finally {
        botao.disabled = false;
      }
    }

    // ==========================================
    // CARREGAR PRODUTOS DO BANCO
    // ==========================================

    async function carregarProdutosBanco() {
      const resposta = await chamarAPI("/produtos");

      produtosBanco = extrairLista(
        resposta,
        "produtos",
      );

      return produtosBanco;
    }

    // ==========================================
    // SINCRONIZAR CARRINHO
    // ==========================================

    async function sincronizarComServidor() {
      const token = localStorage.getItem(STORAGE.token);

      if (!token) {
        renderizarItens();

        mostrarResumo(calcularResumoLocal());

        mostrarMensagem(
          elemento.aviso,
          "Entre na sua conta para sincronizar seu carrinho e continuar a compra.",
          true,
        );

        return;
      }

      try {
        if (!itens.length) {
          prontoNoServidor = true;

          const resposta = await chamarAPI("/carrinho");

          const dados = extrairLista(
            resposta,
            "itens",
          );

          itens = dados.map(normalizarItemBanco);

          salvarCarrinho();

          renderizarItens();

          if (itens.length) {
            await atualizarResumo(false);
          } else {
            mostrarResumo(calcularResumoLocal());
          }

          return;
        }

        await carregarProdutosBanco();

        for (const item of itens) {
          const produtoBanco = localizarProdutoBanco(item);

          if (!produtoBanco) {
            throw new Error(
              `O produto "${item.nome || item.id}" não foi encontrado no banco de dados.`,
            );
          }

          const id = Number(
            produtoBanco.id_produto || produtoBanco.id,
          );

          if (!Number.isInteger(id) || id <= 0) {
            throw new Error("ID de produto inválido.");
          }

          const quantidade = Math.max(
            1,
            Number(item.quantidade) || 1,
          );

          // Esta rota aceita o ID do produto.
          await chamarAPI(`/carrinho/${id}`, {
            method: "PUT",

            body: JSON.stringify({
              quantidade,
            }),
          });
        }

        const resposta = await chamarAPI("/carrinho");

        const dadosBanco = extrairLista(
          resposta,
          "itens",
        );

        itens = dadosBanco.map((itemBanco) => {
          const normalizado = normalizarItemBanco(itemBanco);

          const local = itens.find((item) => {
            const idLocal = idProduto(item);

            if (Number.isInteger(idLocal) && idLocal > 0) {
              return idLocal === normalizado.id_produto;
            }

            return (
              normalizarNome(item.nome) ===
              normalizarNome(normalizado.nome)
            );
          });

          return {
            ...normalizado,

            imagem: local?.imagem || normalizado.imagem,

            descricao:
              local?.descricao || normalizado.descricao,
          };
        });

        salvarCarrinho();

        prontoNoServidor = true;

        renderizarItens();

        if (!itens.length) {
          mostrarResumo(calcularResumoLocal());

          return;
        }

        await atualizarResumo(false);

        mostrarMensagem(
          elemento.aviso,
          "Carrinho sincronizado com sucesso.",
        );
      } catch (erro) {
        prontoNoServidor = false;

        renderizarItens();

        mostrarResumo(calcularResumoLocal());

        mostrarMensagem(
          elemento.aviso,
          `${erro.message} Confira se o servidor e o MySQL estão funcionando.`,
          true,
        );

        console.error("Erro ao sincronizar carrinho:", erro);
      }
    }

    // ==========================================
    // ATUALIZAR RESUMO NA API
    // ==========================================

    async function atualizarResumo(mostrarSucesso = false) {
      if (!prontoNoServidor) {
        throw new Error(
          "O carrinho ainda não foi sincronizado.",
        );
      }

      const idLogistica = Number(
        elemento.tipoEntrega?.value || checkout.idLogistica || 0,
      );

      const cep = idLogistica === 2
        ? ""
        : limparCep(elemento.cep?.value || checkout.cep || "");

      const resposta = await chamarAPI("/pedidos/resumo", {
        method: "POST",
        body: JSON.stringify({
          codigoCupom,
          id_logistica: idLogistica || null,
          cep,
        }),
      });

      const resumo = resposta.resumo || resposta.dados?.resumo;

      if (!resumo) {
        throw new Error(
          "O servidor não retornou o resumo do pedido.",
        );
      }

      mostrarResumo(resumo);

      if (mostrarSucesso && codigoCupom) {
        mostrarMensagem(
          elemento.avisoCupom,
          `Cupom ${codigoCupom} aplicado. Desconto: ${money.format(resumo.desconto || 0)}.`,
        );
      }

      return resumo;
    }

    // ==========================================
    // CEP
    // ==========================================

    elemento.cep?.addEventListener("input", () => {
      elemento.cep.value = formatarCep(elemento.cep.value);
    });

    elemento.tipoEntrega?.addEventListener("change", async () => {
      atualizarCamposEntrega();
      salvarCheckout();

      if (!prontoNoServidor) return;

      try {
        await atualizarResumo(false);
      } catch (erro) {
        mostrarMensagem(elemento.avisoEntrega, erro.message, true);
      }
    });

    elemento.botaoCep?.addEventListener("click", async () => {
      const idLogistica = Number(elemento.tipoEntrega?.value || 0);

      if (!Number.isInteger(idLogistica) || idLogistica <= 0) {
        mostrarMensagem(
          elemento.avisoEntrega,
          "Selecione uma modalidade de entrega.",
          true,
        );

        elemento.tipoEntrega?.focus();

        return;
      }

      const retiradaNaLoja = idLogistica === 2;

      const cep = retiradaNaLoja
        ? ""
        : limparCep(elemento.cep?.value || "");

      if (!retiradaNaLoja && cep.length !== 8) {
        mostrarMensagem(
          elemento.avisoEntrega,
          "Digite um CEP com 8 números.",
          true,
        );

        elemento.cep?.focus();

        return;
      }

      salvarCheckout({ cep, idLogistica });

      if (!prontoNoServidor) {
        mostrarMensagem(
          elemento.avisoEntrega,
          "Dados salvos. Entre na sua conta para calcular o resumo pelo servidor.",
          true,
        );

        return;
      }

      elemento.botaoCep.disabled = true;

      try {
        const resumo = await atualizarResumo(false);

        const frete = resumo.frete == null
          ? "A calcular"
          : money.format(Number(resumo.frete));

        mostrarMensagem(
          elemento.avisoEntrega,
          `Resumo atualizado. Frete: ${frete}.`,
        );
      } catch (erro) {
        mostrarMensagem(elemento.avisoEntrega, erro.message, true);
      } finally {
        atualizarCamposEntrega();
      }
    });

    // ==========================================
    // CUPOM
    // ==========================================

    elemento.botaoCupom?.addEventListener("click", async () => {
      if (!localStorage.getItem(STORAGE.token)) {
        mostrarMensagem(
          elemento.avisoCupom,
          "Entre na sua conta para validar o cupom.",
          true,
        );

        return;
      }

      if (!prontoNoServidor) {
        mostrarMensagem(
          elemento.avisoCupom,
          "Sincronize o carrinho antes de aplicar o cupom.",
          true,
        );

        return;
      }

      const codigoSolicitado = String(
        elemento.cupom?.value || "",
      )
        .trim()
        .toUpperCase();

      elemento.botaoCupom.disabled = true;

      const textoOriginal = elemento.botaoCupom.textContent;

      elemento.botaoCupom.textContent = "Validando...";

      const codigoAnterior = codigoCupom;

      codigoCupom = codigoSolicitado;

      try {
        salvarCheckout({ codigoCupom });

        await atualizarResumo(true);

        if (!codigoCupom) {
          mostrarMensagem(
            elemento.avisoCupom,
            "Cupom removido.",
          );
        }
      } catch (erro) {
        codigoCupom = codigoAnterior;

        salvarCheckout({ codigoCupom });

        if (elemento.cupom) {
          elemento.cupom.value = codigoSolicitado;
        }

        mostrarMensagem(
          elemento.avisoCupom,
          erro.message,
          true,
        );
      } finally {
        elemento.botaoCupom.disabled = false;

        elemento.botaoCupom.textContent = textoOriginal;
      }
    });

    // ==========================================
    // REVISAR PEDIDO
    // ==========================================

    async function revisarPedido(evento) {
      evento?.preventDefault();

      if (processando) return;

      if (!itens.length) {
        mostrarMensagem(
          elemento.aviso,
          "Seu carrinho está vazio. Adicione produtos antes de continuar.",
          true,
        );

        return;
      }

      // Preserva CEP, modalidade e cupom mesmo quando o cliente precisa entrar.
      salvarCheckout();

      const token = localStorage.getItem(STORAGE.token);

      if (!token) {
        mostrarMensagem(
          elemento.aviso,
          "Entre na sua conta para continuar a compra.",
          true,
        );

        sessionStorage.setItem(
          "rocklife_voltar_carrinho",
          "1",
        );

        window.location.href =
          "../cadastro_cliente/cadastro.html?retorno=carrinho";

        return;
      }

      if (!prontoNoServidor) {
        mostrarMensagem(
          elemento.aviso,
          "O carrinho ainda não foi sincronizado. Aguarde a conexão com o servidor.",
          true,
        );

        return;
      }

      const idLogistica = Number(elemento.tipoEntrega?.value || 0);

      if (!Number.isInteger(idLogistica) || idLogistica <= 0) {
        mostrarMensagem(
          elemento.avisoEntrega,
          "Selecione uma modalidade de entrega.",
          true,
        );

        elemento.tipoEntrega?.focus();

        return;
      }

      const retiradaNaLoja = idLogistica === 2;

      const cep = retiradaNaLoja
        ? ""
        : limparCep(elemento.cep?.value || "");

      if (!retiradaNaLoja && cep.length !== 8) {
        mostrarMensagem(
          elemento.avisoEntrega,
          "Informe um CEP com 8 números para entrega.",
          true,
        );

        elemento.cep?.focus();

        return;
      }

      const formaPagamento = document.querySelector(
        'input[name="formaPagamento"]:checked',
      );

      if (!formaPagamento) {
        mostrarMensagem(
          elemento.aviso,
          "Selecione uma forma de pagamento.",
          true,
        );

        document.getElementById("forma-pagamento")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        return;
      }

      const parcelasSelecionadas = document.querySelector(
        'input[name="parcelas"]:checked',
      );

      const parcelas =
        formaPagamento.value === "cartao-credito"
          ? Number(parcelasSelecionadas?.value || 0)
          : 1;

      if (
        formaPagamento.value === "cartao-credito" &&
        ![1, 2, 3, 6, 12].includes(parcelas)
      ) {
        mostrarMensagem(
          elemento.aviso,
          "Selecione a quantidade de parcelas.",
          true,
        );

        document.querySelector(".credit-card-content")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        return;
      }

      processando = true;

      elemento.botaoRevisar.disabled = true;

      const textoOriginal = elemento.botaoRevisar.textContent;

      elemento.botaoRevisar.textContent = "Preparando pedido...";

      try {
        const resumo = await atualizarResumo(false);

        if (
          !resumo ||
          !Array.isArray(resumo.itens) ||
          resumo.itens.length === 0
        ) {
          throw new Error(
            "Não foi possível confirmar os produtos do pedido.",
          );
        }

        salvarCheckout({
          cep,
          idLogistica,
          codigoCupom,
          formaPagamento: formaPagamento.value,

          parcelas,

          subtotal: Number(resumo.subtotal || 0),

          desconto: Number(resumo.desconto || 0),

          total: Number(resumo.total ?? 0),

          frete: resumo.frete == null
            ? null
            : Number(resumo.frete),
        });

        const destino = new URL(
          "../pagamento/pagamento.html",
          window.location.href,
        );

        destino.searchParams.set(
          "formaPagamento",
          formaPagamento.value,
        );

        destino.searchParams.set(
          "parcelas",
          String(parcelas),
        );

        window.location.assign(destino.toString());
      } catch (erro) {
        console.error("Erro ao revisar pedido:", erro);

        mostrarMensagem(
          elemento.aviso,
          erro.message,
          true,
        );

        processando = false;

        elemento.botaoRevisar.disabled = false;

        elemento.botaoRevisar.textContent = textoOriginal;
      }
    }

    elemento.botaoRevisar.addEventListener(
      "click",
      revisarPedido,
    );

    elemento.formulario?.addEventListener(
      "submit",
      (evento) => evento.preventDefault(),
    );

    // ==========================================
    // INICIAR
    // ==========================================

    atualizarCamposEntrega();

    renderizarItens();

    mostrarResumo(calcularResumoLocal());

    await sincronizarComServidor();
  }
})();
