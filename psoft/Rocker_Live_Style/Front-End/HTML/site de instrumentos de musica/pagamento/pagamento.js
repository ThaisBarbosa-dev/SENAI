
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

  const methods = {
    pix: {
      panel: 'detalhesPix',
      title: 'Pix',
      icon: '💠',
      description: 'Pagamento à vista via Pix.',
      detail: 'A aprovação dependerá do provedor de pagamento.'
    },

    'cartao-credito': {
      panel: 'detalhesCredito',
      title: 'Cartão de crédito',
      icon: '💳',
      description: 'Pagamento com cartão de crédito.',
      detail: 'Parcelamento selecionado.'
    },

    'cartao-debito': {
      panel: 'detalhesDebito',
      title: 'Cartão de débito',
      icon: '💳',
      description: 'Pagamento à vista no cartão de débito.',
      detail: 'Débito em conta, mediante provedor.'
    }
  };

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    const params = new URLSearchParams(window.location.search);

    const checkout = readJSON(STORAGE.checkout, {});

    const forma =
      params.get('formaPagamento') ||
      checkout.formaPagamento ||
      '';

    const parcelas = Number(
      params.get('parcelas') ||
      checkout.parcelas ||
      1
    );

    const button = document.getElementById('btnEnviarPedido');
    const notice = document.getElementById('avisoPagamento');

    const method = methods[forma];

    let summary = null;

    function readJSON(key, fallback) {
      try {
        return JSON.parse(
          localStorage.getItem(key) || 'null'
        ) ?? fallback;
      } catch {
        return fallback;
      }
    }

    function setText(id, value) {
      const element = document.getElementById(id);

      if (element) {
        element.textContent = value;
      }
    }

    function showNotice(message, error = false) {
      if (!notice) return;

      notice.hidden = false;

      const strong = notice.querySelector('strong');
      const paragraph = notice.querySelector('p');

      if (strong) {
        strong.textContent = error
          ? 'Não foi possível continuar.'
          : 'Pedido registrado.';
      }

      if (paragraph) {
        paragraph.textContent = message;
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
        throw new Error(
          data.mensagem || 'Erro ao comunicar com o servidor.'
        );
      }

      return data;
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

    function escapeHTML(value) {
      return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]);
    }

    function renderItems(items) {
      const container = document.getElementById(
        'itensResumoPedido'
      );

      if (!container) return;

      container.replaceChildren();

      if (!items.length) {
        const paragraph = document.createElement('p');

        paragraph.textContent =
          'Nenhum produto foi encontrado no carrinho.';

        container.appendChild(paragraph);

        return;
      }

      const localItems = readJSON(STORAGE.cart, []);

      const localMap = new Map(
        localItems.map(item => [String(item.id), item])
      );

      for (const item of items) {
        const local = localMap.get(String(item.id)) || {};

        const image = safeImage(local.imagem);

        const row = document.createElement('article');

        row.className = 'payment-order-item';

        row.innerHTML = `
          <div class="payment-order-thumb">
            ${image
              ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">`
              : '🎸'}
          </div>

          <div class="payment-order-description">

            <strong>${escapeHTML(item.nome)}</strong>

            <span>
              Quantidade: ${Number(item.quantidade)}
            </span>

            <small>
              ${money.format(Number(item.preco))} cada
            </small>

          </div>

          <strong class="payment-order-total">
            ${money.format(
              Number(item.preco) * Number(item.quantidade)
            )}
          </strong>
        `;

        container.appendChild(row);
      }
    }

    function renderSummary(data) {
      summary = data;

      setText(
        'subtotalPagamento',
        money.format(Number(data.subtotal || 0))
      );

      setText(
        'fretePagamento',
        'A combinar (não incluído)'
      );

      setText(
        'descontoPagamento',
        `− ${money.format(Number(data.desconto || 0))}`
      );

      setText(
        'cupomPagamento',
        data.cupom?.codigo || 'Nenhum'
      );

      setText(
        'totalPagamento',
        money.format(Number(data.totalSemFrete || 0))
      );

      setText(
        'cepEntregaPagamento',
        data.cep
          ? `CEP de entrega: ${data.cep}`
          : 'CEP de entrega: não informado'
      );

      renderItems(data.itens || []);
    }

    // Exibe a forma de pagamento escolhida.
    document.querySelectorAll('.payment-info-panel')
      .forEach(panel => {
        panel.hidden = !method || panel.id !== method.panel;
      });

    if (!method) {
      showNotice(
        'Volte ao carrinho, escolha uma forma de pagamento e tente novamente.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    setText('iconePagamento', method.icon);
    setText('tituloFormaPagamento', method.title);
    setText('statusPagamento', 'Selecionado');
    setText('descricaoFormaPagamento', method.description);

    setText(
      'detalhePagamento',
      forma === 'cartao-credito'
        ? `${parcelas} parcela(s)`
        : method.detail
    );

    if (forma === 'cartao-credito') {
      const installmentResult = document.getElementById(
        'resultadoParcelamento'
      );

      if (installmentResult) {
        installmentResult.hidden = false;
      }

      setText(
        'quantidadeParcelas',
        `${parcelas} parcela(s) selecionada(s)`
      );
    }

    // Verifica a sessão do cliente.
    if (!localStorage.getItem(STORAGE.token)) {
      showNotice(
        'Sua sessão não está ativa. Entre na sua conta antes de finalizar o pedido.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    if (
      forma === 'cartao-credito' &&
      ![1, 2, 3, 6, 12].includes(parcelas)
    ) {
      showNotice(
        'A quantidade de parcelas selecionada é inválida. Volte ao carrinho.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    // Busca novamente os valores verdadeiros no servidor.
    try {
      const data = await api('/pedidos/resumo', {
        method: 'POST',

        body: JSON.stringify({
          codigoCupom: checkout.codigoCupom || '',
          cep: checkout.cep || ''
        })
      });

      renderSummary(data.resumo);

      if (notice) notice.hidden = true;

    } catch (error) {
      showNotice(error.message, true);

      if (button) button.disabled = true;

      return;
    }

    // Registra o pedido.
    button?.addEventListener('click', async () => {
      if (!summary || button.disabled) return;

      button.disabled = true;

      const originalText = button.textContent;

      button.textContent = 'Registrando pedido...';

      try {
        const data = await api('/pedidos', {
          method: 'POST',

          body: JSON.stringify({
            formaPagamento: forma,

            parcelas:
              forma === 'cartao-credito'
                ? parcelas
                : 1,

            codigoCupom: checkout.codigoCupom || '',
            cep: checkout.cep || ''
          })
        });

        localStorage.removeItem(STORAGE.cart);
        localStorage.removeItem(STORAGE.checkout);

        setText(
          'statusPagamento',
          'Pedido registrado'
        );

        button.hidden = true;

        showNotice(
          `Pedido #${data.pedido.id_venda} registrado. Subtotal: ${money.format(Number(data.pedido.subtotal))}; desconto: ${money.format(Number(data.pedido.desconto))}. Frete ainda não incluído e aguardando cotação. Nenhuma cobrança foi realizada nesta etapa.`,
          false
        );

      } catch (error) {
        showNotice(error.message, true);

        button.disabled = false;
        button.textContent = originalText;
      }
    });
  }
})();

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

  const methods = {
    pix: {
      panel: 'detalhesPix',
      title: 'Pix',
      icon: '💠',
      description: 'Pagamento à vista via Pix.',
      detail: 'A aprovação dependerá do provedor de pagamento.'
    },

    'cartao-credito': {
      panel: 'detalhesCredito',
      title: 'Cartão de crédito',
      icon: '💳',
      description: 'Pagamento com cartão de crédito.',
      detail: 'Parcelamento selecionado.'
    },

    'cartao-debito': {
      panel: 'detalhesDebito',
      title: 'Cartão de débito',
      icon: '💳',
      description: 'Pagamento à vista no cartão de débito.',
      detail: 'Débito em conta, mediante provedor.'
    }
  };

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    const params = new URLSearchParams(window.location.search);

    const checkout = readJSON(STORAGE.checkout, {});

    const forma =
      params.get('formaPagamento') ||
      checkout.formaPagamento ||
      '';

    const parcelas = Number(
      params.get('parcelas') ||
      checkout.parcelas ||
      1
    );

    const button = document.getElementById('btnEnviarPedido');
    const notice = document.getElementById('avisoPagamento');

    const method = methods[forma];

    let summary = null;

    function readJSON(key, fallback) {
      try {
        return JSON.parse(
          localStorage.getItem(key) || 'null'
        ) ?? fallback;
      } catch {
        return fallback;
      }
    }

    function setText(id, value) {
      const element = document.getElementById(id);

      if (element) {
        element.textContent = value;
      }
    }

    function showNotice(message, error = false) {
      if (!notice) return;

      notice.hidden = false;

      const strong = notice.querySelector('strong');
      const paragraph = notice.querySelector('p');

      if (strong) {
        strong.textContent = error
          ? 'Não foi possível continuar.'
          : 'Pedido registrado.';
      }

      if (paragraph) {
        paragraph.textContent = message;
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
        throw new Error(
          data.mensagem || 'Erro ao comunicar com o servidor.'
        );
      }

      return data;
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

    function escapeHTML(value) {
      return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]);
    }

    function renderItems(items) {
      const container = document.getElementById(
        'itensResumoPedido'
      );

      if (!container) return;

      container.replaceChildren();

      if (!items.length) {
        const paragraph = document.createElement('p');

        paragraph.textContent =
          'Nenhum produto foi encontrado no carrinho.';

        container.appendChild(paragraph);

        return;
      }

      const localItems = readJSON(STORAGE.cart, []);

      const localMap = new Map(
        localItems.map(item => [String(item.id), item])
      );

      for (const item of items) {
        const local = localMap.get(String(item.id)) || {};

        const image = safeImage(local.imagem);

        const row = document.createElement('article');

        row.className = 'payment-order-item';

        row.innerHTML = `
          <div class="payment-order-thumb">
            ${image
              ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">`
              : '🎸'}
          </div>

          <div class="payment-order-description">

            <strong>${escapeHTML(item.nome)}</strong>

            <span>
              Quantidade: ${Number(item.quantidade)}
            </span>

            <small>
              ${money.format(Number(item.preco))} cada
            </small>

          </div>

          <strong class="payment-order-total">
            ${money.format(
              Number(item.preco) * Number(item.quantidade)
            )}
          </strong>
        `;

        container.appendChild(row);
      }
    }

    function renderSummary(data) {
      summary = data;

      setText(
        'subtotalPagamento',
        money.format(Number(data.subtotal || 0))
      );

      setText(
        'fretePagamento',
        'A combinar (não incluído)'
      );

      setText(
        'descontoPagamento',
        `− ${money.format(Number(data.desconto || 0))}`
      );

      setText(
        'cupomPagamento',
        data.cupom?.codigo || 'Nenhum'
      );

      setText(
        'totalPagamento',
        money.format(Number(data.totalSemFrete || 0))
      );

      setText(
        'cepEntregaPagamento',
        data.cep
          ? `CEP de entrega: ${data.cep}`
          : 'CEP de entrega: não informado'
      );

      renderItems(data.itens || []);
    }

    // Exibe a forma de pagamento escolhida.
    document.querySelectorAll('.payment-info-panel')
      .forEach(panel => {
        panel.hidden = !method || panel.id !== method.panel;
      });

    if (!method) {
      showNotice(
        'Volte ao carrinho, escolha uma forma de pagamento e tente novamente.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    setText('iconePagamento', method.icon);
    setText('tituloFormaPagamento', method.title);
    setText('statusPagamento', 'Selecionado');
    setText('descricaoFormaPagamento', method.description);

    setText(
      'detalhePagamento',
      forma === 'cartao-credito'
        ? `${parcelas} parcela(s)`
        : method.detail
    );

    if (forma === 'cartao-credito') {
      const installmentResult = document.getElementById(
        'resultadoParcelamento'
      );

      if (installmentResult) {
        installmentResult.hidden = false;
      }

      setText(
        'quantidadeParcelas',
        `${parcelas} parcela(s) selecionada(s)`
      );
    }

    // Verifica a sessão do cliente.
    if (!localStorage.getItem(STORAGE.token)) {
      showNotice(
        'Sua sessão não está ativa. Entre na sua conta antes de finalizar o pedido.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    if (
      forma === 'cartao-credito' &&
      ![1, 2, 3, 6, 12].includes(parcelas)
    ) {
      showNotice(
        'A quantidade de parcelas selecionada é inválida. Volte ao carrinho.',
        true
      );

      if (button) button.disabled = true;

      return;
    }

    // Busca novamente os valores verdadeiros no servidor.
    try {
      const data = await api('/pedidos/resumo', {
        method: 'POST',

        body: JSON.stringify({
          codigoCupom: checkout.codigoCupom || '',
          cep: checkout.cep || ''
        })
      });

      renderSummary(data.resumo);

      if (notice) notice.hidden = true;

    } catch (error) {
      showNotice(error.message, true);

      if (button) button.disabled = true;

      return;
    }

    // Registra o pedido.
    button?.addEventListener('click', async () => {
      if (!summary || button.disabled) return;

      button.disabled = true;

      const originalText = button.textContent;

      button.textContent = 'Registrando pedido...';

      try {
        const data = await api('/pedidos', {
          method: 'POST',

          body: JSON.stringify({
            formaPagamento: forma,

            parcelas:
              forma === 'cartao-credito'
                ? parcelas
                : 1,

            codigoCupom: checkout.codigoCupom || '',
            cep: checkout.cep || ''
          })
        });

        localStorage.removeItem(STORAGE.cart);
        localStorage.removeItem(STORAGE.checkout);

        setText(
          'statusPagamento',
          'Pedido registrado'
        );

        button.hidden = true;

        showNotice(
          `Pedido #${data.pedido.id_venda} registrado. Subtotal: ${money.format(Number(data.pedido.subtotal))}; desconto: ${money.format(Number(data.pedido.desconto))}. Frete ainda não incluído e aguardando cotação. Nenhuma cobrança foi realizada nesta etapa.`,
          false
        );

      } catch (error) {
        showNotice(error.message, true);

        button.disabled = false;
        button.textContent = originalText;
      }
    });
  }
})();
