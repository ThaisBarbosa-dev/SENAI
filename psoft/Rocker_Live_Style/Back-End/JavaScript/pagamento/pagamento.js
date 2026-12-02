document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const formaPagamento = params.get("formaPagamento");
  const parcelas = params.get("parcelas");

  const iconeEl = document.getElementById("iconePagamento");
  const tituloEl = document.getElementById("tituloFormaPagamento");
  const statusEl = document.getElementById("statusPagamento");
  const descricaoEl = document.getElementById("descricaoFormaPagamento");
  const detalheEl = document.getElementById("detalhePagamento");

  const painelPix = document.getElementById("detalhesPix");
  const painelCredito = document.getElementById("detalhesCredito");
  const painelDebito = document.getElementById("detalhesDebito");
  const avisoEl = document.getElementById("avisoPagamento");

  const resultadoParcelamentoEl = document.getElementById("resultadoParcelamento");
  const quantidadeParcelasEl = document.getElementById("quantidadeParcelas");
  const btnEnviarPedido = document.getElementById("btnEnviarPedido");

  // Esconde todos os painéis específicos antes de aplicar o escolhido
  [painelPix, painelCredito, painelDebito, avisoEl].forEach((el) => {
    if (el) el.hidden = true;
  });
  if (resultadoParcelamentoEl) resultadoParcelamentoEl.hidden = true;

  if (formaPagamento === "pix") {
    iconeEl.textContent = "💠";
    tituloEl.textContent = "Pix";
    statusEl.textContent = "Selecionado";
    descricaoEl.textContent = "Pagamento à vista via Pix.";
    detalheEl.textContent = "Aprovação imediata após pagamento";
    painelPix.hidden = false;
  } else if (formaPagamento === "cartao-credito") {
    iconeEl.textContent = "💳";
    tituloEl.textContent = "Cartão de crédito";
    statusEl.textContent = "Selecionado";
    descricaoEl.textContent = "Pagamento com cartão de crédito.";
    detalheEl.textContent = parcelas ? `Parcelamento: ${parcelas}` : "Parcelamento a definir";
    painelCredito.hidden = false;

    if (parcelas && resultadoParcelamentoEl && quantidadeParcelasEl) {
      quantidadeParcelasEl.textContent = parcelas;
      resultadoParcelamentoEl.hidden = false;
    }
  } else if (formaPagamento === "cartao-debito") {
    iconeEl.textContent = "💳";
    tituloEl.textContent = "Cartão de débito";
    statusEl.textContent = "Selecionado";
    descricaoEl.textContent = "Pagamento à vista no cartão de débito.";
    detalheEl.textContent = "Débito em conta";
    painelDebito.hidden = false;
  } else {
    statusEl.textContent = "Pendente";
    avisoEl.hidden = false;
  }

  btnEnviarPedido?.addEventListener("click", () => {
    if (!formaPagamento) {
      alert("Selecione uma forma de pagamento no carrinho antes de confirmar.");
      return;
    }
    statusEl.textContent = "Confirmado";
    alert(`Pedido enviado com a forma de pagamento: ${formaPagamento}.`);
  });
});