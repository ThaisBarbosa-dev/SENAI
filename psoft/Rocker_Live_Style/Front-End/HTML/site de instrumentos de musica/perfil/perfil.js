"use strict";

const API = "http://localhost:3000/api";

const token = localStorage.getItem("rocklife_token");

const nomeSaudacao = document.getElementById("nomeSaudacao");

async function carregarPerfil() {
  if (!token) {
    window.location.href = "cadastro.html";
    return;
  }

  try {
    const resposta = await fetch(`${API}/perfil`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem);
    }

    const cliente = dados.cliente;

    document.getElementById("nome").textContent = cliente.nome_cliente;

    document.getElementById("email").textContent = cliente.email;

    document.getElementById("telefone").textContent =
      cliente.telefone || "Não informado";

    document.getElementById("endereco").textContent =
      cliente.endereco || "Não informado";

    document.getElementById("cep").textContent = cliente.cep || "Não informado";

    nomeSaudacao.textContent = `Olá, ${cliente.nome_cliente}!`;

    document.getElementById("iniciais").textContent = cliente.nome_cliente
      .split(" ")
      .slice(0, 2)
      .map((nome) => nome[0])
      .join("")
      .toUpperCase();

    carregarPedidos();
  } catch (erro) {
    console.error("Erro ao carregar perfil:", erro);

    alert("Não foi possível carregar seu perfil.");
  }
}

async function carregarPedidos() {
  const lista = document.getElementById("listaPedidos");

  try {
    const resposta = await fetch(`${API}/perfil/pedidos`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem);
    }

    if (dados.pedidos.length === 0) {
      lista.textContent = "Você ainda não realizou compras.";
      return;
    }

    lista.innerHTML = "";

    dados.pedidos.forEach((pedido) => {
      const item = document.createElement("div");

      item.className = "pedido-item";

      const total = Number(pedido.preco_unitario) * Number(pedido.quantidade);

      item.textContent =
        `Pedido #${pedido.id_venda} - ` +
        `${pedido.nome_produto} - ` +
        `${pedido.quantidade} unidade(s) - ` +
        `R$ ${total.toFixed(2).replace(".", ",")}`;

      lista.appendChild(item);
    });
  } catch (erro) {
    console.error("Erro ao carregar pedidos:", erro);

    lista.textContent = "Não foi possível carregar os pedidos.";
  }
}

// Sair da conta
document.getElementById("btn-sair").addEventListener("click", () => {
  localStorage.removeItem("rocklife_token");
  localStorage.removeItem("rocklife_cliente");

  window.location.href = "cadastro.html";
});

// Inicializa o perfil
carregarPerfil();
