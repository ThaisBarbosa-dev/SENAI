
/* =========================================================
   ROCKLIFE STORE
   VITRINE, CATEGORIAS E MODAL DE CONTA

   1. Cliente seleciona um produto.
   2. Clica em adicionar ao carrinho.
   3. Sem login, aparece a pergunta sobre a conta.
   4. O produto escolhido fica guardado.
   5. Cliente segue para login ou cadastro.
   6. Com login, o produto pode ser adicionado ao carrinho.

   Nesta etapa o carrinho utiliza localStorage.
========================================================= */

(() => {
  "use strict";

  const STORAGE = {
    token: "rocklife_token",
    cart: "rocklife_carrinho_local",
    pending: "rocklife_item_pendente",
    notice: "rocklife_mensagem_loja",
  };

  document.addEventListener("DOMContentLoaded", iniciarLoja);

  function iniciarLoja() {
    // ELEMENTOS DO HTML
    const modal = document.getElementById("modal-conta");

    const painelModal = modal?.querySelector(".modal-conta__painel");

    const botaoFechar = modal?.querySelector(".modal-conta__fechar");

    const botaoLogin = document.getElementById("btn-conta-sim");

    const botaoCadastro = document.getElementById("btn-conta-nao");

    const contadorCarrinho = document.getElementById("contador-carrinho");

    const menuCategorias = document.querySelector(
      'nav[aria-label="Categorias da loja"]',
    );

    const produtos = [
      ...document.querySelectorAll(
        "#instrumentos article[data-categoria], #roupas article[data-categoria]",
      ),
    ];

    let elementoQueAbriuModal = null;

    // =========================================
    // LOCAL STORAGE
    // =========================================

    function lerJSON(chave, valorPadrao) {
      try {
        const valor = localStorage.getItem(chave);

        return valor ? JSON.parse(valor) : valorPadrao;
      } catch (erro) {
        console.warn(`Não foi possível ler ${chave}.`, erro);

        return valorPadrao;
      }
    }

    function salvarJSON(chave, valor) {
      try {
        localStorage.setItem(chave, JSON.stringify(valor));

        return true;
      } catch (erro) {
        console.error(`Não foi possível salvar ${chave}.`, erro);

        mostrarAviso(
          "Não foi possível guardar os dados neste navegador.",
          "erro",
        );

        return false;
      }
    }

    function obterCarrinho() {
      const carrinho = lerJSON(STORAGE.cart, []);

      return Array.isArray(carrinho) ? carrinho : [];
    }

    // =========================================
    // AVISOS NA TELA
    // =========================================

    function mostrarAviso(texto, tipo = "sucesso") {
      let aviso = document.getElementById("aviso-rocklife");

      if (!aviso) {
        aviso = document.createElement("div");

        aviso.id = "aviso-rocklife";

        aviso.className = "rocklife-toast";

        aviso.setAttribute("role", "status");

        aviso.setAttribute("aria-live", "polite");

        document.body.appendChild(aviso);
      }

      aviso.className = `rocklife-toast rocklife-toast--${tipo}`;

      aviso.textContent = texto;

      aviso.hidden = false;

      window.clearTimeout(mostrarAviso.timer);

      mostrarAviso.timer = window.setTimeout(() => {
        aviso.hidden = true;
      }, 4200);
    }

    // Mensagem enviada pelo login ou cadastro.
    const mensagemPendente = localStorage.getItem(STORAGE.notice);

    if (mensagemPendente) {
      localStorage.removeItem(STORAGE.notice);

      mostrarAviso(mensagemPendente);
    }

    // =========================================
    // CONVERTER PREÇO
    // =========================================

    function converterPreco(texto) {
      const normalizado = String(texto || "")
        .replace(/[^\d,.-]/g, "")
        .replace(/\./g, "")
        .replace(",", ".");

      const preco = Number(normalizado);

      return Number.isFinite(preco) ? preco : 0;
    }

    // =========================================
    // TRANSFORMAR CARD EM PRODUTO
    // =========================================

    function criarProdutoDoCard(card) {
      const titulo = card.querySelector("h3");

      const imagem = card.querySelector("img");

      const precos = [...card.querySelectorAll("strong")];

      const precoVisivel = precos.length
        ? precos[precos.length - 1].textContent
        : "";

      if (!titulo || !precoVisivel) {
        mostrarAviso(
          "Não foi possível identificar os dados deste produto.",
          "erro",
        );

        return null;
      }

      const nome = titulo.textContent.trim();

      const id =
        card.dataset.produtoId ||
        nome
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

      const preco = converterPreco(precoVisivel);

      if (!id || !nome || preco <= 0) {
        mostrarAviso("O preço ou o nome deste produto está inválido.", "erro");

        return null;
      }

      return {
        id,

        nome,

        preco,

        imagem: imagem ? imagem.currentSrc || imagem.src : "",

        categoria: card.dataset.categoria || "outros",

        quantidade: 1,
      };
    }

    // =========================================
    // ATUALIZAR CONTADOR DO CARRINHO
    // =========================================

    function atualizarContadorCarrinho() {
      if (!contadorCarrinho) return;

      const quantidade = obterCarrinho().reduce((total, item) => {
        return total + Math.max(0, Number(item.quantidade) || 0);
      }, 0);

      contadorCarrinho.textContent = String(quantidade);
    }

    // =========================================
    // ADICIONAR PRODUTO
    // =========================================

    function adicionarAoCarrinho(produto) {
      const carrinho = obterCarrinho();

      const itemExistente = carrinho.find((item) => item.id === produto.id);

      if (itemExistente) {
        itemExistente.quantidade = (Number(itemExistente.quantidade) || 0) + 1;
      } else {
        carrinho.push(produto);
      }

      if (salvarJSON(STORAGE.cart, carrinho)) {
        atualizarContadorCarrinho();

        mostrarAviso(`${produto.nome} foi adicionado ao carrinho.`);
      }
    }

    // =========================================
    // ABRIR MODAL
    // =========================================

    function abrirModal(produto, botaoOrigem) {
      if (!modal || !painelModal) {
        mostrarAviso(
          "A janela de conta não foi encontrada. Confira o index.html.",
          "erro",
        );

        return;
      }

      // Guarda o produto escolhido.
      if (!salvarJSON(STORAGE.pending, produto)) {
        return;
      }

      elementoQueAbriuModal = botaoOrigem || document.activeElement;

      modal.hidden = false;

      modal.setAttribute("aria-hidden", "false");

      document.body.classList.add("modal-conta-aberto");

      window.requestAnimationFrame(() => {
        if (botaoFechar) {
          botaoFechar.focus();
        } else {
          painelModal.focus();
        }
      });
    }

    // =========================================
    // FECHAR MODAL
    // =========================================

    function fecharModal(limparProdutoPendente = true) {
      if (!modal || modal.hidden) return;

      modal.hidden = true;

      modal.setAttribute("aria-hidden", "true");

      document.body.classList.remove("modal-conta-aberto");

      if (limparProdutoPendente) {
        localStorage.removeItem(STORAGE.pending);
      }

      if (elementoQueAbriuModal && document.contains(elementoQueAbriuModal)) {
        elementoQueAbriuModal.focus();
      }

      elementoQueAbriuModal = null;
    }

    // =========================================
    // CLIQUE EM ADICIONAR AO CARRINHO
    // =========================================

    document.addEventListener("click", (evento) => {
      const alvo = evento.target;

      if (!(alvo instanceof Element)) return;

      const botaoAdicionar = alvo.closest(
        'button[data-acao="adicionar-carrinho"]',
      );

      if (!botaoAdicionar) return;

      const card = botaoAdicionar.closest("article[data-categoria]");

      if (!card) return;

      evento.preventDefault();

      const produto = criarProdutoDoCard(card);

      if (!produto) return;

      const token = localStorage.getItem(STORAGE.token);

      // Se já estiver logado, adiciona diretamente.
      if (token) {
        adicionarAoCarrinho(produto);
      } else {
        // Se não estiver logado, pergunta sobre a conta.
        abrirModal(produto, botaoAdicionar);
      }
    });

    // =========================================
    // BOTÃO: JÁ POSSUI CONTA
    // =========================================

    botaoLogin?.addEventListener("click", () => {
      const produtoPendente = lerJSON(STORAGE.pending, null);

      if (!produtoPendente) {
        mostrarAviso(
          "Não encontramos o produto escolhido. Selecione-o novamente.",
          "erro",
        );

        return;
      }

      window.location.href = "../cadastro_cliente/cadastro.html";
    });

    // =========================================
    // BOTÃO: CRIAR CONTA
    // =========================================

    botaoCadastro?.addEventListener("click", () => {
      const produtoPendente = lerJSON(STORAGE.pending, null);

      if (!produtoPendente) {
        mostrarAviso(
          "Não encontramos o produto escolhido. Selecione-o novamente.",
          "erro",
        );

        return;
      }

      window.location.href = "../cadastro_cliente/criar_conta.html";
    });

    // =========================================
    // FECHAR AO CLICAR NO X OU FUNDO
    // =========================================

    modal?.addEventListener("click", (evento) => {
      const alvo = evento.target;

      if (alvo instanceof Element && alvo.closest("[data-fechar-modal]")) {
        fecharModal(true);
      }
    });

    // =========================================
    // TECLADO: ESC E TAB
    // =========================================

    modal?.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();

        fecharModal(true);

        return;
      }

      if (evento.key !== "Tab" || modal.hidden) {
        return;
      }

      const elementosFocaveis = [
        ...modal.querySelectorAll(
          'button:not([disabled]):not([tabindex="-1"]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((elemento) => elemento.offsetParent !== null);

      if (elementosFocaveis.length === 0) return;

      const primeiro = elementosFocaveis[0];

      const ultimo = elementosFocaveis[elementosFocaveis.length - 1];

      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();

        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();

        primeiro.focus();
      }
    });

    // Atualiza o contador quando a página abre.
    atualizarContadorCarrinho();

    // Inicia os filtros de categorias.
    iniciarFiltros(menuCategorias, produtos);
  }

  // =====================================================
  // FILTROS DE CATEGORIAS E INDICADOR DE LOCALIZAÇÃO
  // =====================================================

  function iniciarFiltros(menu, produtos) {
    if (!menu || produtos.length === 0) return;

    const atalhos = [...menu.querySelectorAll("a[data-categoria]")];

    const secoes = [...document.querySelectorAll("#instrumentos, #roupas")];

    if (atalhos.length === 0) return;

    // =========================================
    // CRIAR INDICADOR DE CATEGORIA
    // =========================================

    let indicador = menu.querySelector(".category-nav__status");

    if (!indicador) {
      indicador = document.createElement("div");

      indicador.className = "category-nav__status";

      const texto = document.createElement("p");

      texto.append("Você está visualizando: ");

      const nomeCategoria = document.createElement("strong");

      nomeCategoria.id = "categoria-atual-nome";

      texto.appendChild(nomeCategoria);

      const quantidade = document.createElement("span");

      quantidade.id = "categoria-atual-quantidade";

      indicador.append(texto, quantidade);

      menu.appendChild(indicador);
    }

    const nomeIndicador = indicador.querySelector("#categoria-atual-nome");

    const quantidadeIndicador = indicador.querySelector(
      "#categoria-atual-quantidade",
    );

    // =========================================
    // SELECIONAR ATALHO
    // =========================================

    function selecionarAtalho(atalhoSelecionado) {
      atalhos.forEach((atalho) => {
        const ativo = atalho === atalhoSelecionado;

        atalho.classList.toggle("categoria-ativa", ativo);

        if (ativo) {
          atalho.setAttribute("aria-current", "page");
        } else {
          atalho.removeAttribute("aria-current");
        }
      });
    }

    // =========================================
    // FILTRAR PRODUTOS
    // =========================================

    function filtrar(categoria) {
      produtos.forEach((produto) => {
        const mostrar =
          categoria === "todos" || produto.dataset.categoria === categoria;

        produto.classList.toggle("produto-oculto", !mostrar);

        produto.classList.remove("produto-destacado");
      });

      const atalho = atalhos.find(
        (item) => item.dataset.categoria === categoria,
      );

      const nome = atalho ? atalho.textContent.trim() : "Todos os Produtos";

      const visiveis = produtos.filter(
        (produto) => !produto.classList.contains("produto-oculto"),
      );

      if (nomeIndicador) {
        nomeIndicador.textContent = nome;
      }

      if (quantidadeIndicador) {
        quantidadeIndicador.textContent = `${visiveis.length} produto(s) encontrado(s)`;
      }

      secoes.forEach((secao) => {
        const temProduto = [
          ...secao.querySelectorAll("article[data-categoria]"),
        ].some((produto) => !produto.classList.contains("produto-oculto"));

        secao.classList.toggle("secao-oculta", !temProduto);
      });

      return visiveis;
    }

    // =========================================
    // MOSTRAR ONDE ESTÁ A CATEGORIA
    // =========================================

    function destacarDestino(resultados, destino) {
      const primeiro = resultados[0];

      const secao =
        primeiro?.closest("section") || document.querySelector(destino);

      if (!secao) return;

      if (primeiro) {
        primeiro.classList.add("produto-destacado");

        window.setTimeout(() => {
          primeiro.classList.remove("produto-destacado");
        }, 2300);
      }

      secao.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }

    // =========================================
    // CLIQUES NOS ATALHOS
    // =========================================

    atalhos.forEach((atalho) => {
      atalho.addEventListener("click", (evento) => {
        evento.preventDefault();

        const categoria = atalho.dataset.categoria || "todos";

        const destino = atalho.getAttribute("href") || "#instrumentos";

        selecionarAtalho(atalho);

        const resultados = filtrar(categoria);

        destacarDestino(resultados, destino);
      });
    });

    // Estado inicial.
    const todos = atalhos.find(
      (atalho) => atalho.dataset.categoria === "todos",
    );

    filtrar("todos");

    if (todos) {
      selecionarAtalho(todos);
    }
  }
})();
