"use strict";

const API = (
  window.ROCKLIFE_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

const token = localStorage.getItem("rocklife_token");

const listaPedidos = document.getElementById("listaPedidos");
const nomeSaudacao = document.getElementById("nomeSaudacao");

function mostrarErro(mensagem) {
  listaPedidos.textContent = mensagem;
}

async function lerResposta(resposta) {
  try {
    return await resposta.json();
  } catch {
    return {};
  }
}

async function carregarPerfil() {
  if (!token) {
    window.location.href = "../cadastro_cliente/cadastro.html";
    return;
  }

  try {
    const resposta = await fetch(`${API}/auth/perfil`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const dados = await lerResposta(resposta);

    if (!resposta.ok) {
      throw new Error(dados.mensagem || "Não foi possível carregar o perfil.");
    }

    const cliente = dados.cliente;

    if (!cliente) {
      throw new Error("O servidor não retornou os dados do cliente.");
    }

    document.getElementById("nome").textContent =
      cliente.nome_cliente || "Não informado";

    document.getElementById("email").textContent =
      cliente.email || "Não informado";

    document.getElementById("telefone").textContent =
      cliente.telefone || "Não informado";

    document.getElementById("endereco").textContent =
      cliente.endereco || "Não informado";

    document.getElementById("cep").textContent =
      cliente.cep || "Não informado";

    nomeSaudacao.textContent = `Olá, ${cliente.nome_cliente || "cliente"}!`;

    const nomes = (cliente.nome_cliente || "Rock Life")
      .trim()
      .split(/\s+/)
      .slice(0, 2);

    document.getElementById("iniciais").textContent = nomes
      .map((nome) => nome[0] || "")
      .join("")
      .toUpperCase();

    await carregarPedidos();
  } catch (erro) {
    console.error("Erro ao carregar perfil:", erro);
    alert(erro.message || "Não foi possível carregar seu perfil.");
  }
}

async function carregarPedidos() {
  try {
    const resposta = await fetch(`${API}/pedidos/meus`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const dados = await lerResposta(resposta);

    if (!resposta.ok) {
      throw new Error(dados.mensagem || "Não foi possível carregar os pedidos.");
    }

    const pedidos = Array.isArray(dados.pedidos) ? dados.pedidos : [];

    if (pedidos.length === 0) {
      listaPedidos.textContent = "Você ainda não realizou compras.";
      return;
    }

    listaPedidos.replaceChildren();

    pedidos.forEach((pedido) => {
      const item = document.createElement("div");
      item.className = "pedido-item";

      const total = Number(pedido.total || 0)
        .toFixed(2)
        .replace(".", ",");

      item.textContent =
        `Pedido #${pedido.id_pedido} — ` +
        `R$ ${total} — ` +
        `${pedido.status_pedido || "Status não informado"}`;

      listaPedidos.appendChild(item);
    });
  } catch (erro) {
    console.error("Erro ao carregar pedidos:", erro);
    mostrarErro("Não foi possível carregar os pedidos.");
  }
}

document.getElementById("btn-sair").addEventListener("click", () => {
  localStorage.removeItem("rocklife_token");
  localStorage.removeItem("rocklife_cliente");
  window.location.href = "../cadastro_cliente/cadastro.html";
});

carregarPerfil();