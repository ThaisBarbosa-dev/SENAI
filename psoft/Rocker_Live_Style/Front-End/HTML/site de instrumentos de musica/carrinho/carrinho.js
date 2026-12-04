
(() => {
  'use strict';

  const API = (window.ROCKLIFE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

  const STORAGE = {
    token: 'rocklife_token',
    cart: 'rocklife_carrinho_local',
    checkout: 'rocklife_checkout'
  };

  const money = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    const list = document.getElementById('listaCarrinho');
    const empty = document.getElementById('carrinhoVazio');
    const notice = document.getElementById('avisoCarrinho');
    const couponNotice = document.getElementById('avisoCupom');
    const deliveryNotice = document.getElementById('avisoEntrega');

    const couponInput = document.getElementById('coupon');
    const couponButton = document.getElementById('btnAplicarCupom');
    const cepInput = document.getElementById('cep');
    const saveCepButton = document.getElementById('btnConsultarFrete');
    const continueButton = document.getElementById('btnRevisarPedido');

    if (!list || !continueButton) {
      console.error('RockLife: elementos principais do carrinho não foram encontrados.');
      return;
    }

    let items = readJSON(STORAGE.cart, []);
    let checkout = readJSON(STORAGE.checkout, {});
    let couponCode = String(checkout.codigoCupom || '').toUpperCase();
    let serverReady = false;
    let currentSummary = null;

    if (couponInput && couponCode) couponInput.value = couponCode;
    if (cepInput && checkout.cep) cepInput.value = checkout.cep;

    function readJSON(key, fallback) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        return value == null ? fallback : value;
      } catch {
        return fallback;
      }
    }

    function writeJSON(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    }

    function setMessage(element, message, error = false) {
      if (!element) return;

      element.textContent = message;
      element.classList.toggle('feedback-erro', error);
      element.classList.toggle('feedback-sucesso', !error);
    }

    function escapeHTML(value) {
      return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]);
    }

    function safeImage(value) {
      if (!value) return '';

      try {
        const url = new URL(value, window.location.href);

        return ['http:', 'https:'].includes(url.protocol)
          ? url.href
          : '';
      } catch {
        return '';
      }
    }

    async function api(path, options = {}) {
      const token = localStorage.getItem(STORAGE.token);

      const response = await fetch(`${API}${path}`, {
        ...options,

        headers: {
          'Content-Type': 'application/json',

          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),

          ...(options.headers || {})
        }
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error = new Error(
          data.mensagem || 'Não foi possível comunicar com o servidor.'
        );

        error.status = response.status;
        throw error;
      }

      return data;
    }

    function renderItems() {
      list.replaceChildren();

      if (empty) empty.hidden = items.length > 0;

      for (const item of items) {
        const quantity = Math.max(
          1,
          Number(item.quantidade) || 1
        );

        const price = Number(item.preco) || 0;

        const article = document.createElement('article');

        article.className = 'cart-item';
        article.dataset.productId = String(item.id);

        const image = safeImage(item.imagem);

        article.innerHTML = `
          <div class="product-thumb" aria-hidden="true">
            ${image
              ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">`
              : '🎸'}
          </div>

          <div class="product-info">

            <span class="product-category">
              ${escapeHTML(item.categoria || 'PRODUTO ROCKLIFE')}
            </span>

            <h4>${escapeHTML(item.nome || 'Produto')}</h4>

            <p>${escapeHTML(item.descricao || '')}</p>

            <div class="cart-item-actions">

              <button type="button"
                class="quantity-button"
                data-action="decrease"
                aria-label="Diminuir quantidade">−</button>

              <span class="quantity">
                Quantidade: ${quantity}
              </span>

              <button type="button"
                class="quantity-button"
                data-action="increase"
                aria-label="Aumentar quantidade">+</button>

              <button type="button"
                class="remove-item"
                data-action="remove">Remover</button>

            </div>
          </div>

          <div class="product-price">
            <span>Preço unitário</span>
            <strong>${money.format(price)}</strong>
            <small>Total: ${money.format(price * quantity)}</small>
          </div>
        `;

        article.addEventListener('click', async event => {
          const button = event.target.closest('button[data-action]');

          if (!button) return;

          const current = items.find(
            row => String(row.id) === String(item.id)
          );

          if (!current) return;

          if (button.dataset.action === 'remove') {
            items = items.filter(
              row => String(row.id) !== String(item.id)
            );

            writeJSON(STORAGE.cart, items);
            renderItems();

            if (serverReady) {
              try {
                await api(
                  `/carrinho/${encodeURIComponent(item.id)}`,
                  { method: 'DELETE' }
                );
              } catch (error) {
                setMessage(notice, error.message, true);
              }
            }

            await refreshSummary(false);
            return;
          }

          const step =
            button.dataset.action === 'increase' ? 1 : -1;

          current.quantidade = Math.max(
            1,
            Math.min(99, (Number(current.quantidade) || 1) + step)
          );

          writeJSON(STORAGE.cart, items);
          renderItems();

          if (serverReady) {
            try {
              await api(
                `/carrinho/${encodeURIComponent(item.id)}`,
                {
                  method: 'PUT',
                  body: JSON.stringify({
                    quantidade: current.quantidade
                  })
                }
              );

              await refreshSummary(false);

            } catch (error) {
              current.quantidade = Math.max(
                1,
                current.quantidade - step
              );

              writeJSON(STORAGE.cart, items);
              renderItems();

              setMessage(notice, error.message, true);
            }
          }
        });

        list.appendChild(article);
      }
    }

    function renderSummary(summary) {
      currentSummary = summary;

      const subtotal = Number(summary?.subtotal || 0);
      const discount = Number(summary?.desconto || 0);

      const total = Number(
        summary?.totalSemFrete ?? subtotal - discount
      );

      setText('subtotalCarrinho', money.format(subtotal));
      setText('descontoCarrinho', `− ${money.format(discount)}`);

      setText('freteCarrinho', 'A combinar');
      setText('freteResumoCarrinho', 'A combinar');
      setText('taxasCarrinho', 'A informar');

      setText('totalCarrinho', money.format(total));
    }

    function setText(id, value) {
      const element = document.getElementById(id);

      if (element) element.textContent = value;
    }

    async function syncWithServer() {
      const token = localStorage.getItem(STORAGE.token);

      if (!token) {
        renderItems();

        const subtotal = items.reduce(
          (sum, item) =>
            sum +
            (Number(item.preco) || 0) *
            (Number(item.quantidade) || 1),
          0
        );

        renderSummary({
          subtotal,
          desconto: 0,
          totalSemFrete: subtotal
        });

        setMessage(
          notice,
          'Entre na sua conta para sincronizar e concluir seu pedido.',
          true
        );

        return;
      }

      try {
        // Sincroniza os produtos locais com o banco.
        // O servidor consulta os preços verdadeiros no MySQL.
        for (const item of items) {
          await api(
            `/carrinho/${encodeURIComponent(item.id)}`,
            {
              method: 'PUT',
              body: JSON.stringify({
                quantidade: Number(item.quantidade) || 1
              })
            }
          );
        }

        const fromDatabase = await api('/carrinho');

        const localById = new Map(
          items.map(item => [String(item.id), item])
        );

        items = fromDatabase.map(item => ({
          ...item,
          id: String(item.id),

          imagem:
            localById.get(String(item.id))?.imagem || '',

          descricao:
            localById.get(String(item.id))?.descricao || ''
        }));

        writeJSON(STORAGE.cart, items);

        serverReady = true;

        renderItems();

        try {
          await refreshSummary(false);

        } catch (summaryError) {
          couponCode = '';

          saveCheckout({ codigoCupom: '' });

          if (couponInput) couponInput.value = '';

          const subtotal = items.reduce(
            (sum, item) =>
              sum +
              (Number(item.preco) || 0) *
              (Number(item.quantidade) || 1),
            0
          );

          renderSummary({
            subtotal,
            desconto: 0,
            totalSemFrete: subtotal
          });

          setMessage(
            couponNotice,
            summaryError.message,
            true
          );
        }

        setMessage(
          notice,
          'Produtos sincronizados com o banco de dados.'
        );

      } catch (error) {
        renderItems();

        setMessage(
          notice,
          `${error.message} Confira o cadastro dos produtos e a conexão com o MySQL.`,
          true
        );
      }
    }

    async function refreshSummary(showSuccess) {
      if (!serverReady || items.length === 0) {
        const subtotal = items.reduce(
          (sum, item) =>
            sum +
            (Number(item.preco) || 0) *
            (Number(item.quantidade) || 1),
          0
        );

        renderSummary({
          subtotal,
          desconto: 0,
          totalSemFrete: subtotal
        });

        if (items.length === 0) {
          couponCode = '';

          saveCheckout({ codigoCupom: '' });

          if (couponInput) couponInput.value = '';
        }

        return null;
      }

      const data = await api('/pedidos/resumo', {
        method: 'POST',

        body: JSON.stringify({
          codigoCupom: couponCode,
          cep: normalizeCep(
            cepInput?.value || checkout.cep || ''
          )
        })
      });

      renderSummary(data.resumo);

      if (showSuccess && couponCode) {
        setMessage(
          couponNotice,
          `Cupom ${couponCode} aplicado: desconto de ${money.format(data.resumo.desconto)}.`
        );
      }

      return data.resumo;
    }

    function normalizeCep(value) {
      return String(value || '')
        .replace(/\D/g, '')
        .slice(0, 8);
    }

    function saveCheckout(extra = {}) {
      checkout = {
        ...checkout,
        ...extra,

        codigoCupom: couponCode,

        cep: normalizeCep(
          cepInput?.value || checkout.cep || ''
        )
      };

      writeJSON(STORAGE.checkout, checkout);
    }

    // Formata o CEP.
    if (cepInput) {
      cepInput.addEventListener('input', () => {
        const digits = normalizeCep(cepInput.value);

        cepInput.value = digits.length > 5
          ? `${digits.slice(0, 5)}-${digits.slice(5)}`
          : digits;
      });
    }

    // Botão de envio das informações para pagamento.
    saveCepButton?.addEventListener(
      'click',
      continuarParaPagamento
    );

    // Aplicação do cupom.
    couponButton?.addEventListener('click', async () => {
      if (!localStorage.getItem(STORAGE.token)) {
        setMessage(
          couponNotice,
          'Entre na sua conta para validar um cupom.',
          true
        );

        return;
      }

      if (!serverReady) {
        setMessage(
          couponNotice,
          'O carrinho ainda não foi sincronizado com o servidor.',
          true
        );

        return;
      }

      const requestedCode = String(
        couponInput?.value || ''
      ).trim().toUpperCase();

      couponButton.disabled = true;

      const original = couponButton.textContent;
      couponButton.textContent = 'Validando...';

      try {
        couponCode = requestedCode;

        saveCheckout({ codigoCupom: couponCode });

        if (!couponCode) {
          setMessage(couponNotice, 'Cupom removido.');
        }

        await refreshSummary(Boolean(couponCode));

        if (couponCode && currentSummary) {
          setMessage(
            couponNotice,
            `Cupom ${couponCode} aplicado. Você economiza ${money.format(currentSummary.desconto)}.`
          );
        }

      } catch (error) {
        couponCode = '';

        saveCheckout({ codigoCupom: '' });

        if (couponInput) {
          couponInput.value = requestedCode;
        }

        await refreshSummary(false).catch(() => {});

        setMessage(couponNotice, error.message, true);

      } finally {
        couponButton.disabled = false;
        couponButton.textContent = original;
      }
    });

    async function continuarParaPagamento(event) {
      event.preventDefault();

      if (!items.length) {
        setMessage(
          notice,
          'Adicione pelo menos um produto antes de continuar.',
          true
        );

        return;
      }

      if (!localStorage.getItem(STORAGE.token)) {
        setMessage(
          notice,
          'Entre na sua conta antes de finalizar o pedido.',
          true
        );

        window.setTimeout(() => {
          window.location.href =
            '../cadastro_cliente/cadastro.html';
        }, 900);

        return;
      }

      if (!serverReady) {
        setMessage(
          notice,
          'Não foi possível sincronizar seu carrinho. Verifique o servidor e o MySQL.',
          true
        );

        return;
      }

      const cep = normalizeCep(cepInput?.value || '');

      if (cep.length !== 8) {
        setMessage(
          deliveryNotice,
          'Informe um CEP com 8 números antes de enviar o pedido para pagamento.',
          true
        );

        cepInput?.focus();
        return;
      }

      const payment = document.querySelector(
        'input[name="formaPagamento"]:checked'
      );

      if (!payment) {
        setMessage(
          notice,
          'Selecione Pix, cartão de crédito ou cartão de débito.',
          true
        );

        document.getElementById('forma-pagamento')
          ?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });

        return;
      }

      const installments = document.querySelector(
        'input[name="parcelas"]:checked'
      );

      if (
        payment.value === 'cartao-credito' &&
        !installments
      ) {
        setMessage(
          notice,
          'Escolha a quantidade de parcelas do cartão de crédito.',
          true
        );

        document.querySelector('.credit-card-content')
          ?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });

        return;
      }

      try {
        // O servidor recalcula os valores antes de avançar.
        const resumo = await refreshSummary(false);

        saveCheckout({
          cep,
          codigoCupom: couponCode,

          formaPagamento: payment.value,

          parcelas:
            payment.value === 'cartao-credito'
              ? Number(installments.value)
              : 1,

          totalSemFrete: Number(
            resumo?.totalSemFrete || 0
          )
        });

        const url = new URL(
          '../pagamento/pagamento.html',
          window.location.href
        );

        url.searchParams.set(
          'formaPagamento',
          payment.value
        );

        url.searchParams.set(
          'parcelas',
          String(
            payment.value === 'cartao-credito'
              ? installments.value
              : 1
          )
        );

        window.location.href = url.toString();

      } catch (error) {
        setMessage(notice, error.message, true);
      }
    }

    continueButton.addEventListener(
      'click',
      continuarParaPagamento
    );

    renderItems();

    await syncWithServer();
  }
})();
