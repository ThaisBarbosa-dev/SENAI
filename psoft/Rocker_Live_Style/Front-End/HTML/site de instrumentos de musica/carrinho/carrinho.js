(() => {
  "use strict";

  const API = (window.ROCKLIFE_API_URL || "http://localhost:3000/api").replace(
    /\/$/,
    "",
  );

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

  async function iniciarCarrinho() {
    const lista = document.getElementById("listaCarrinho");
    const vazio = document.getElementById("carrinhoVazio");
    const aviso = document.getElementById("avisoCarrinho");
    const avisoCupom = document.getElementById("avisoCupom");
    const avisoEntrega = document.getElementById("avisoEntrega");
    const campoCupom = document.getElementById("coupon");
    const botaoCupom = document.getElementById("btnAplicarCupom");
    const campoCep = document.getElementById("cep");
    const botaoCep = document.getElementById("btnConsultarFrete");
    const botaoRevisar = document.getElementById("btnRevisarPedido");
    const formularioPagamento = document.getElementById("formPagamento");

    if (!lista || !botaoRevisar) {
      console.error("Não encontrei os elementos do carrinho.");
      return;
    }

    let itens = lerJSON(STORAGE.cart, []);
    if (!Array.isArray(itens)) itens = [];

    let checkout = lerJSON(STORAGE.checkout, {});
    let codigoCupom = String(checkout.codigoCupom || "")
      .trim()
      .toUpperCase();
    let prontoNoServidor = false;
    let resumoAtual = null;
    let produtosBanco = [];

    if (campoCupom) campoCupom.value = codigoCupom;
    if (campoCep && checkout.cep) campoCep.value = formatarCep(checkout.cep);

    function lerJSON(chave, padrao) {
      try {
        const valor = JSON.parse(localStorage.getItem(chave) || "null");
        return valor == null ? padrao : valor;
      } catch {
        return padrao;
      }
    }

    function salvarJSON(chave, valor) {
      localStorage.setItem(chave, JSON.stringify(valor));
    }

    function mostrarMensagem(elemento, mensagem, erro = false) {
      if (!elemento) return;

      elemento.textContent = mensagem;
      elemento.classList.toggle("feedback-erro", erro);
      elemento.classList.toggle("feedback-sucesso", !erro);
    }

    function definirTexto(id, texto) {
      const elemento = document.getElementById(id);
      if (elemento) elemento.textContent = texto;
    }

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

        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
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
      const digitos = limparCep(valor);

      return digitos.length > 5
        ? `${digitos.slice(0, 5)}-${digitos.slice(5)}`
        : digitos;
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
        const erro = new Error(
          dados.mensagem || "Erro ao comunicar com o servidor.",
        );

        erro.status = resposta.status;
        throw erro;
      }

      return dados;
    }

    function salvarCheckout(extra = {}) {
      checkout = {
        ...checkout,
        ...extra,
        codigoCupom,
        cep: limparCep(campoCep?.value || checkout.cep || ""),
      };

      salvarJSON(STORAGE.checkout, checkout);
    }

    function calcularResumoLocal() {
      const subtotal = itens.reduce((total, item) => {
        return (
          total + (Number(item.preco) || 0) * (Number(item.quantidade) || 1)
        );
      }, 0);

      return {
        subtotal,
        desconto: 0,
        totalSemFrete: subtotal,
      };
    }

    function mostrarResumo(resumo) {
      resumoAtual = resumo;

      const subtotal = Number(resumo?.subtotal || 0);
      const desconto = Number(resumo?.desconto || 0);

      const total = Number(resumo?.totalSemFrete ?? subtotal - desconto);

      definirTexto("subtotalCarrinho", money.format(subtotal));
      definirTexto("descontoCarrinho", `− ${money.format(desconto)}`);
      definirTexto("freteCarrinho", "A combinar");
      definirTexto("freteResumoCarrinho", "A combinar");
      definirTexto("taxasCarrinho", "A informar");
      definirTexto("totalCarrinho", money.format(total));
    }

    function renderizarItens() {
      lista.replaceChildren();

      if (vazio) {
        vazio.hidden = itens.length > 0;
      }

      if (!itens.length) {
        mostrarResumo({
          subtotal: 0,
          desconto: 0,
          totalSemFrete: 0,
        });

        return;
      }

      for (const item of itens) {
        const quantidade = Math.max(1, Number(item.quantidade) || 1);

        const preco = Number(item.preco) || 0;

        const artigo = document.createElement("article");

        artigo.className = "cart-item";
        artigo.dataset.productId = String(item.id);

        const imagem = imagemSegura(item.imagem);

        artigo.innerHTML = `
          <div class="product-thumb" aria-hidden="true">
            ${
              imagem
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
              >−</button>

              <span class="quantity">
                Quantidade: ${quantidade}
              </span>

              <button
                type="button"
                class="quantity-button"
                data-action="increase"
              >+</button>

              <button
                type="button"
                class="remove-item"
                data-action="remove"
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
          const botao = evento.target.closest("button[data-action]");

          if (!botao) return;

          const atual = itens.find(
            (registro) => String(registro.id) === String(item.id),
          );

          if (!atual) return;

          botao.disabled = true;

          try {
            if (botao.dataset.action === "remove") {
              if (prontoNoServidor) {
                await chamarAPI(`/carrinho/${encodeURIComponent(atual.id)}`, {
                  method: "DELETE",
                });
              }

              itens = itens.filter(
                (registro) => String(registro.id) !== String(atual.id),
              );
            } else {
              const passo = botao.dataset.action === "increase" ? 1 : -1;

              const novaQuantidade = Math.max(
                1,
                Math.min(99, (Number(atual.quantidade) || 1) + passo),
              );

              if (prontoNoServidor) {
                await chamarAPI(`/carrinho/${encodeURIComponent(atual.id)}`, {
                  method: "PUT",
                  body: JSON.stringify({
                    quantidade: novaQuantidade,
                  }),
                });
              }

              atual.quantidade = novaQuantidade;
            }

            salvarJSON(STORAGE.cart, itens);
            renderizarItens();

            if (prontoNoServidor) {
              await atualizarResumo(false);
            } else {
              mostrarResumo(calcularResumoLocal());
            }
          } catch (erro) {
            mostrarMensagem(aviso, erro.message, true);
          } finally {
            botao.disabled = false;
          }
        });

        lista.appendChild(artigo);
      }
    }

    async function carregarProdutosBanco() {
      const dados = await chamarAPI("/produtos");

      if (!Array.isArray(dados)) {
        throw new Error("A API de produtos não retornou uma lista válida.");
      }

      produtosBanco = dados;

      return dados;
    }

    function localizarProdutoBanco(item) {
      const id = Number(item.id);

      let produto =
        Number.isInteger(id) && id > 0
          ? produtosBanco.find(
              (registro) => Number(registro.id_produto || registro.id) === id,
            )
          : null;

      if (!produto && item.nome) {
        const nome = normalizarNome(item.nome);

        produto = produtosBanco.find(
          (registro) =>
            normalizarNome(registro.nome_produto || registro.nome) === nome,
        );
      }

      return produto;
    }

    async function sincronizarComServidor() {
      const token = localStorage.getItem(STORAGE.token);

      if (!token) {
        renderizarItens();
        mostrarResumo(calcularResumoLocal());

        mostrarMensagem(
          aviso,
          "Entre na sua conta para sincronizar seu carrinho e continuar a compra.",
          true,
        );

        return;
      }

      try {
        await carregarProdutosBanco();

        for (const item of itens) {
          const produtoBanco = localizarProdutoBanco(item);

          if (!produtoBanco) {
            throw new Error(
              `O produto "${item.nome || item.id}" não foi encontrado na tabela produtos. Confira o nome cadastrado no MySQL.`,
            );
          }

          const idProduto = Number(produtoBanco.id_produto || produtoBanco.id);

          const quantidade = Math.max(1, Number(item.quantidade) || 1);

          await chamarAPI(`/carrinho/${idProduto}`, {
            method: "PUT",
            body: JSON.stringify({ quantidade }),
          });
        }

        const dadosBanco = await chamarAPI("/carrinho");

        if (!Array.isArray(dadosBanco)) {
          throw new Error("A API do carrinho não retornou uma lista válida.");
        }

        const mapaLocal = new Map(itens.map((item) => [String(item.id), item]));

        const mapaNomeLocal = new Map(
          itens.map((item) => [normalizarNome(item.nome), item]),
        );

        itens = dadosBanco.map((itemBanco) => {
          const local =
            mapaLocal.get(String(itemBanco.id)) ||
            mapaNomeLocal.get(normalizarNome(itemBanco.nome)) ||
            {};

          return {
            id: String(itemBanco.id),
            nome: itemBanco.nome,
            preco: Number(itemBanco.preco),
            quantidade: Number(itemBanco.quantidade),
            categoria: itemBanco.categoria || local.categoria || "Produto",
            imagem: local.imagem || "",
            descricao: local.descricao || "",
          };
        });

        salvarJSON(STORAGE.cart, itens);

        prontoNoServidor = true;

        renderizarItens();

        if (!itens.length) {
          mostrarResumo({
            subtotal: 0,
            desconto: 0,
            totalSemFrete: 0,
          });

          mostrarMensagem(
            aviso,
            "Seu carrinho está vazio. Adicione produtos na loja.",
          );

          return;
        }

        try {
          await atualizarResumo(false);
        } catch (erroResumo) {
          if (codigoCupom) {
            codigoCupom = "";

            salvarCheckout({ codigoCupom: "" });

            if (campoCupom) {
              campoCupom.value = "";
            }

            await atualizarResumo(false);

            mostrarMensagem(avisoCupom, erroResumo.message, true);
          } else {
            throw erroResumo;
          }
        }

        mostrarMensagem(aviso, "Carrinho sincronizado com o banco de dados.");
      } catch (erro) {
        prontoNoServidor = false;

        renderizarItens();
        mostrarResumo(calcularResumoLocal());

        mostrarMensagem(
          aviso,
          `${erro.message} Confira se o servidor e o MySQL estão funcionando.`,
          true,
        );
      }
    }

    async function atualizarResumo(mostrarSucesso) {
      if (!prontoNoServidor) return null;

      const dados = await chamarAPI("/carrinho/resumo", {
        method: "POST",

        body: JSON.stringify({
          codigoCupom,
          cep: limparCep(campoCep?.value || checkout.cep || ""),
        }),
      });

      mostrarResumo(dados.resumo);

      if (mostrarSucesso && codigoCupom) {
        mostrarMensagem(
          avisoCupom,
          `Cupom ${codigoCupom} aplicado. Desconto: ${money.format(dados.resumo.desconto)}.`,
        );
      }

      return dados.resumo;
    }

    campoCep?.addEventListener("input", () => {
      campoCep.value = formatarCep(campoCep.value);
    });

    botaoCep?.addEventListener("click", async () => {
      const cep = limparCep(campoCep?.value || "");

      if (cep.length !== 8) {
        mostrarMensagem(avisoEntrega, "Digite um CEP com 8 números.", true);

        campoCep?.focus();

        return;
      }

      salvarCheckout({ cep });

      if (!prontoNoServidor) {
        mostrarMensagem(
          avisoEntrega,
          "CEP salvo. Entre na conta e sincronize o carrinho para atualizar o resumo.",
          true,
        );

        return;
      }

      botaoCep.disabled = true;

      try {
        await atualizarResumo(false);

        mostrarMensagem(
          avisoEntrega,
          "CEP salvo no resumo do pedido. O valor do frete ainda será calculado separadamente.",
        );
      } catch (erro) {
        mostrarMensagem(avisoEntrega, erro.message, true);
      } finally {
        botaoCep.disabled = false;
      }
    });

    botaoCupom?.addEventListener("click", async () => {
      if (!localStorage.getItem(STORAGE.token)) {
        mostrarMensagem(
          avisoCupom,
          "Entre na sua conta para validar o cupom.",
          true,
        );

        return;
      }

      if (!prontoNoServidor) {
        mostrarMensagem(
          avisoCupom,
          "Sincronize o carrinho antes de aplicar o cupom.",
          true,
        );

        return;
      }

      const codigoSolicitado = String(campoCupom?.value || "")
        .trim()
        .toUpperCase();

      botaoCupom.disabled = true;

      const textoOriginal = botaoCupom.textContent;
      botaoCupom.textContent = "Validando...";

      const codigoAnterior = codigoCupom;
      codigoCupom = codigoSolicitado;

      try {
        salvarCheckout({ codigoCupom });

        await atualizarResumo(Boolean(codigoCupom));

        if (!codigoCupom) {
          mostrarMensagem(avisoCupom, "Cupom removido.");
        } else {
          mostrarMensagem(
            avisoCupom,
            `Cupom ${codigoCupom} aplicado com sucesso.`,
          );
        }
      } catch (erro) {
        codigoCupom = codigoAnterior;

        salvarCheckout({ codigoCupom });

        if (campoCupom) {
          campoCupom.value = codigoSolicitado;
        }

        mostrarMensagem(avisoCupom, erro.message, true);
      } finally {
        botaoCupom.disabled = false;
        botaoCupom.textContent = textoOriginal;
      }
    });

    async function revisarPedido(evento) {
      evento?.preventDefault();

      if (botaoRevisar.disabled) return;

      if (!itens.length) {
        mostrarMensagem(
          aviso,
          "Seu carrinho está vazio. Adicione produtos antes de continuar.",
          true,
        );

        return;
      }

      if (!localStorage.getItem(STORAGE.token)) {
        mostrarMensagem(
          aviso,
          "Entre na sua conta para continuar a compra.",
          true,
        );

        sessionStorage.setItem("rocklife_voltar_carrinho", "1");

        window.location.href =
          "../cadastro_cliente/cadastro.html?retorno=carrinho";

        return;
      }

      if (!prontoNoServidor) {
        mostrarMensagem(
          aviso,
          "O carrinho ainda não foi sincronizado. Confira a conexão com o servidor e o MySQL.",
          true,
        );

        return;
      }

      const cep = limparCep(campoCep?.value || "");

      if (cep.length !== 8) {
        mostrarMensagem(
          avisoEntrega,
          "Informe um CEP com 8 números antes de revisar o pedido.",
          true,
        );

        campoCep?.focus();

        return;
      }

      const formaPagamento = document.querySelector(
        'input[name="formaPagamento"]:checked',
      );

      if (!formaPagamento) {
        mostrarMensagem(
          aviso,
          "Selecione Pix, cartão de crédito ou cartão de débito.",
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
          aviso,
          "Escolha a quantidade de parcelas do cartão de crédito.",
          true,
        );

        document.querySelector(".credit-card-content")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        return;
      }

      botaoRevisar.disabled = true;

      const textoOriginal = botaoRevisar.textContent;

      botaoRevisar.textContent = "Preparando pedido...";

      try {
        const resumo = await atualizarResumo(false);

        if (!resumo || !Array.isArray(resumo.itens) || !resumo.itens.length) {
          throw new Error("Não foi possível montar o resumo do pedido.");
        }

        salvarCheckout({
          cep,
          codigoCupom,
          formaPagamento: formaPagamento.value,
          parcelas,
          subtotal: Number(resumo.subtotal || 0),
          desconto: Number(resumo.desconto || 0),
          totalSemFrete: Number(resumo.totalSemFrete || 0),
        });

        const destino = new URL(
          "../pagamento/pagamento.html",
          window.location.href,
        );

        destino.searchParams.set("formaPagamento", formaPagamento.value);

        destino.searchParams.set("parcelas", String(parcelas));

        window.location.href = destino.toString();
      } catch (erro) {
        mostrarMensagem(aviso, erro.message, true);

        botaoRevisar.disabled = false;
        botaoRevisar.textContent = textoOriginal;
      }
    }

    botaoRevisar.addEventListener("click", revisarPedido);

    formularioPagamento?.addEventListener("submit", (evento) =>
      evento.preventDefault(),
    );

    renderizarItens();

    mostrarResumo(calcularResumoLocal());

    await sincronizarComServidor();
  }
})();
