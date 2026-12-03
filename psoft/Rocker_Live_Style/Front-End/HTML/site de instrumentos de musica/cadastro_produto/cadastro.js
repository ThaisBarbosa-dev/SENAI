
/* =========================================================
   ROCKLIFE STORE
   FILTRO DE PRODUTOS + GUIA DE LOCALIZAÇÃO
   ========================================================= */

// Espera o HTML carregar completamente.
document.addEventListener("DOMContentLoaded", () => {


    /* =====================================================
       1. CAPTURAR OS ELEMENTOS DO HTML
       ===================================================== */

    // Menu de categorias.
    const menu = document.querySelector(
        'nav[aria-label="Categorias da loja"]'
    );

    // Links de cada categoria.
    const atalhos = menu
        ? [...menu.querySelectorAll("a[data-categoria]")]
        : [];

    // Produtos das duas vitrines.
    const produtos = [
        ...document.querySelectorAll(
            "#instrumentos article[data-categoria], " +
            "#roupas article[data-categoria]"
        )
    ];

    // Seções que possuem produtos.
    const secoes = [
        ...document.querySelectorAll(
            "#instrumentos, #roupas"
        )
    ];

    // Indicador da categoria atual.
    const categoriaAtual = document.getElementById(
        "categoria-atual"
    );

    // Quantidade de produtos encontrados.
    const quantidadeProdutos = document.getElementById(
        "quantidade-produtos"
    );


    /* =====================================================
       2. ELEMENTOS DO GUIA DE LOCALIZAÇÃO
       ===================================================== */

    const guia = document.getElementById(
        "guia-localizacao"
    );

    const guiaCategoria = document.getElementById(
        "guia-categoria"
    );

    const guiaSecao = document.getElementById(
        "guia-secao"
    );

    const guiaProduto = document.getElementById(
        "guia-produto"
    );

    const guiaInstrucao = document.getElementById(
        "guia-instrucao"
    );


    // Verifica se os elementos principais existem.
    if (!menu || atalhos.length === 0 || produtos.length === 0) {

        console.error(
            "RockLife: verifique o menu, os produtos e os atributos data-categoria no HTML."
        );

        return;

    }


    // Guarda o último produto destacado.
    let produtoAnterior = null;



    /* =====================================================
       3. ATUALIZAR O MENU DE CATEGORIAS
       ===================================================== */

    function atualizarMenu(atalhoSelecionado) {

        atalhos.forEach((atalho) => {

            // Verifica qual categoria está selecionada.
            const selecionado =
                atalho === atalhoSelecionado;

            // Adiciona ou remove o destaque vermelho.
            atalho.classList.toggle(
                "categoria-ativa",
                selecionado
            );

            // Atualiza a informação de acessibilidade.
            if (selecionado) {

                atalho.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                atalho.removeAttribute(
                    "aria-current"
                );

            }

        });


        // Atualiza o nome da categoria no indicador.
        if (categoriaAtual) {

            categoriaAtual.textContent =
                atalhoSelecionado.textContent.trim();

        }

    }



    /* =====================================================
       4. ATUALIZAR A QUANTIDADE DE PRODUTOS
       ===================================================== */

    function atualizarQuantidade(total) {

        if (!quantidadeProdutos) {
            return;
        }

        // Escolhe a mensagem no singular ou plural.
        if (total === 1) {

            quantidadeProdutos.textContent =
                "1 produto encontrado";

        } else {

            quantidadeProdutos.textContent =
                `${total} produtos encontrados`;

        }

    }



    /* =====================================================
       5. FILTRAR OS PRODUTOS
       ===================================================== */

    function filtrarProdutos(categoriaEscolhida) {

        // Contador de produtos encontrados.
        let encontrados = 0;


        // Percorre todos os produtos.
        produtos.forEach((produto) => {

            // Lê a categoria cadastrada no HTML.
            const categoriaProduto =
                produto.dataset.categoria;


            // Verifica se o produto corresponde à categoria.
            const corresponde =
                categoriaEscolhida === "todos" ||
                categoriaProduto === categoriaEscolhida;


            // Mostra ou esconde o produto.
            produto.classList.toggle(
                "produto-oculto",
                !corresponde
            );


            // Conta os produtos visíveis.
            if (corresponde) {

                encontrados++;

            }

        });



        /* =================================================
           ESCONDER SEÇÕES SEM PRODUTOS
           ================================================= */

        secoes.forEach((secao) => {

            // Verifica se existe algum produto visível.
            const possuiProdutoVisivel = [
                ...secao.querySelectorAll("article")
            ].some((produto) => {

                return !produto.classList.contains(
                    "produto-oculto"
                );

            });


            // Esconde a seção quando não possui resultados.
            secao.classList.toggle(
                "secao-oculta",
                !possuiProdutoVisivel
            );

        });


        // Atualiza a quantidade de produtos.
        atualizarQuantidade(encontrados);


        // Retorna somente os produtos encontrados.
        return produtos.filter((produto) => {

            return !produto.classList.contains(
                "produto-oculto"
            );

        });

    }



    /* =====================================================
       6. REMOVER DESTAQUE DO PRODUTO ANTERIOR
       ===================================================== */

    function removerDestaqueAnterior() {

        if (produtoAnterior) {

            produtoAnterior.classList.remove(
                "produto-destacado"
            );

            produtoAnterior = null;

        }

    }



    /* =====================================================
       7. MOSTRAR O GUIA DE LOCALIZAÇÃO
       ===================================================== */

    function mostrarGuia(atalho, resultados) {

        // Se o guia não estiver no HTML, encerra a função.
        if (!guia) {
            return;
        }


        // Torna o guia visível.
        guia.hidden = false;


        // Mostra a categoria que o cliente selecionou.
        if (guiaCategoria) {

            guiaCategoria.textContent =
                atalho.textContent.trim();

        }


        // Remove o destaque anterior.
        removerDestaqueAnterior();



        /* =================================================
           VERIFICAR SE EXISTEM PRODUTOS
           ================================================= */

        if (resultados.length === 0) {

            if (guiaSecao) {

                guiaSecao.textContent =
                    "Nenhuma seção encontrada";

            }

            if (guiaProduto) {

                guiaProduto.textContent =
                    "Nenhum produto encontrado";

            }

            if (guiaInstrucao) {

                guiaInstrucao.textContent =
                    "Esta categoria ainda não possui produtos cadastrados.";

            }

            // Mantém o guia visível para o cliente.
            guia.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });

            return;

        }



        /* =================================================
           LOCALIZAR O PRIMEIRO PRODUTO ENCONTRADO
           ================================================= */

        // Seleciona o primeiro produto da lista filtrada.
        const primeiroProduto = resultados[0];


        // Descobre em qual seção o produto está.
        const secao = primeiroProduto.closest("section");


        // Captura o título da seção.
        const tituloSecao = secao
            ? secao.querySelector("h2")
            : null;


        // Captura o nome do produto.
        const nomeProduto = primeiroProduto.querySelector(
            "h3"
        );



        /* =================================================
           ATUALIZAR AS INFORMAÇÕES DO GUIA
           ================================================= */

        if (guiaSecao) {

            guiaSecao.textContent = tituloSecao
                ? tituloSecao.textContent.trim()
                : "Vitrine de produtos";

        }


        if (guiaProduto) {

            guiaProduto.textContent = nomeProduto
                ? nomeProduto.textContent.trim()
                : "Produto selecionado";

        }


        if (guiaInstrucao) {

            guiaInstrucao.textContent =
                "O produto está destacado logo abaixo. Acompanhe a borda vermelha.";

        }



        /* =================================================
           DESTACAR O PRODUTO ENCONTRADO
           ================================================= */

        primeiroProduto.classList.add(
            "produto-destacado"
        );


        // Guarda o produto destacado.
        produtoAnterior = primeiroProduto;



        /* =================================================
           LEVAR O CLIENTE ATÉ O PRODUTO
           ================================================= */

        primeiroProduto.scrollIntoView({

            behavior: "smooth",

            block: "center"

        });

    }



    /* =====================================================
       8. EVENTO DE CLIQUE NOS ATALHOS
       ===================================================== */

    atalhos.forEach((atalho) => {

        // Detecta o clique na categoria.
        atalho.addEventListener("click", (evento) => {

            // Impede o comportamento padrão do link.
            evento.preventDefault();


            // Descobre qual categoria foi selecionada.
            const categoriaEscolhida =
                atalho.dataset.categoria;


            // Filtra os produtos.
            const resultados = filtrarProdutos(
                categoriaEscolhida
            );


            // Atualiza o destaque do menu.
            atualizarMenu(atalho);


            // Mostra o guia de localização.
            mostrarGuia(
                atalho,
                resultados
            );

        });

    });



    /* =====================================================
       9. CONFIGURAÇÃO INICIAL DA LOJA
       ===================================================== */

    // Procura o atalho Todos os Produtos.
    const atalhoTodos = atalhos.find((atalho) => {

        return atalho.dataset.categoria === "todos";

    });


    // Define a categoria inicial.
    if (atalhoTodos) {

        atualizarMenu(atalhoTodos);

        const resultadosIniciais =
            filtrarProdutos("todos");

        atualizarQuantidade(
            resultadosIniciais.length
        );

    }

});
