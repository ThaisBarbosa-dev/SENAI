/* =========================================================
   ROCKLIFE STORE - LOGIN DO CLIENTE
   Endpoint: POST http://localhost:3000/api/auth/login
   ========================================================= */

(() => {
    'use strict';

    const API_BASE_URL = (
        window.ROCKLIFE_API_URL || 'http://localhost:3000/api'
    ).replace(/\/$/, '');

    const STORAGE = {
        token: 'rocklife_token',
        cliente: 'rocklife_cliente',
        cart: 'rocklife_carrinho_local',
        pending: 'rocklife_item_pendente',
        notice: 'rocklife_mensagem_loja'
    };

    document.addEventListener('DOMContentLoaded', iniciarLogin);

    function iniciarLogin() {
        const form = document.getElementById('form-login');

        if (!form) {
            console.warn(
                'RockLife: formulário #form-login não encontrado.'
            );
            return;
        }

        const campoEmail = document.getElementById('usuario');
        const campoSenha = document.getElementById('senha');

        const botaoEnviar = form.querySelector(
            'button[type="submit"]'
        );

        const mensagem = criarAreaMensagem(
            form,
            'mensagem-login'
        );

        form.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            ocultarMensagem(mensagem);

            if (!form.reportValidity()) return;

            const email =
                campoEmail?.value.trim().toLowerCase() || '';

            const senha = campoSenha?.value || '';

            if (!email || !senha) {
                mostrarMensagem(
                    mensagem,
                    'Informe seu e-mail e sua senha.'
                );
                return;
            }

            const textoOriginal =
                botaoEnviar?.textContent || 'Entrar na Conta';

            bloquearBotao(botaoEnviar, 'Entrando...');

            try {
                const resposta = await fetch(
                    `${API_BASE_URL}/auth/login`,
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type': 'application/json'
                        },

                        body: JSON.stringify({
                            email,
                            senha
                        })
                    }
                );

                const dados = await lerResposta(resposta);

                if (!resposta.ok) {
                    throw new Error(
                        dados.mensagem ||
                        'Não foi possível entrar na conta.'
                    );
                }

                if (!dados.token || !dados.cliente) {
                    throw new Error(
                        'O servidor não retornou os dados de acesso esperados.'
                    );
                }

                // Salva o token de autenticação.
                localStorage.setItem(
                    STORAGE.token,
                    dados.token
                );

                // Salva os dados do cliente.
                localStorage.setItem(
                    STORAGE.cliente,
                    JSON.stringify(dados.cliente)
                );

                // Recupera o produto escolhido antes do login.
                adicionarProdutoPendenteAoCarrinho(
                    dados.cliente
                );

                // Retorna para a loja.
                window.location.href =
                    '../cadastro_produto/index.html';

            } catch (erro) {
                console.error(
                    'Erro no login RockLife:',
                    erro
                );

                mostrarMensagem(
                    mensagem,
                    traduzirErro(erro)
                );

            } finally {
                desbloquearBotao(
                    botaoEnviar,
                    textoOriginal
                );
            }
        });
    }

    // -------------------------------------------------
    // RECUPERAR PRODUTO PENDENTE
    // -------------------------------------------------

    function adicionarProdutoPendenteAoCarrinho(cliente) {
        const produtoPendente = lerJSON(
            STORAGE.pending,
            null
        );

        if (produtoPendente && produtoPendente.id) {
            const carrinho = lerJSON(
                STORAGE.cart,
                []
            );

            const lista = Array.isArray(carrinho)
                ? carrinho
                : [];

            const existente = lista.find(
                (item) => item.id === produtoPendente.id
            );

            if (existente) {
                existente.quantidade =
                    (Number(existente.quantidade) || 0) + 1;
            } else {
                lista.push(produtoPendente);
            }

            localStorage.setItem(
                STORAGE.cart,
                JSON.stringify(lista)
            );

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

    // -------------------------------------------------
    // LER DADOS DO LOCALSTORAGE
    // -------------------------------------------------

    function lerJSON(chave, padrao) {
        try {
            const valor = localStorage.getItem(chave);

            return valor
                ? JSON.parse(valor)
                : padrao;

        } catch {
            return padrao;
        }
    }

    // -------------------------------------------------
    // LER RESPOSTA DA API
    // -------------------------------------------------

    async function lerResposta(resposta) {
        try {
            return await resposta.json();
        } catch {
            return {};
        }
    }

    // -------------------------------------------------
    // ÁREA DE MENSAGENS
    // -------------------------------------------------

    function criarAreaMensagem(form, id) {
        let elemento = document.getElementById(id);

        if (!elemento) {
            elemento = document.createElement('p');

            elemento.id = id;

            elemento.className = 'auth-feedback';

            elemento.setAttribute('role', 'status');

            elemento.setAttribute('aria-live', 'polite');

            elemento.hidden = true;

            form.prepend(elemento);
        }

        return elemento;
    }

    function mostrarMensagem(
        elemento,
        texto,
        tipo = 'erro'
    ) {
        elemento.textContent = texto;

        elemento.className =
            `auth-feedback auth-feedback--${tipo}`;

        elemento.hidden = false;
    }

    function ocultarMensagem(elemento) {
        elemento.hidden = true;
        elemento.textContent = '';
    }

    // -------------------------------------------------
    // BOTÃO DE ENVIO
    // -------------------------------------------------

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

    // -------------------------------------------------
    // TRATAMENTO DE ERROS
    // -------------------------------------------------

    function traduzirErro(erro) {
        if (erro instanceof TypeError) {
            return 'Não foi possível conectar à API. Confira se o servidor Node.js está ligado em http://localhost:3000.';
        }

        return erro.message ||
            'Ocorreu um erro ao entrar na conta.';
    }
})();