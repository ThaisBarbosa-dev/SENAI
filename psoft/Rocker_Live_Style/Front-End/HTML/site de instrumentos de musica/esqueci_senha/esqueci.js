
(() => {
  'use strict';

  const API = (window.ROCKLIFE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('.auth-form');
    const email = document.getElementById('email');
    const codigo = document.getElementById('codigo-recuperacao');
    const senha = document.getElementById('nova-senha');
    const solicitar = document.getElementById('btn-solicitar-codigo');
    const salvar = document.getElementById('btn-senha');

    if (!form || !email || !codigo || !senha || !solicitar || !salvar) return;

    const mensagem = document.createElement('p');
    mensagem.className = 'auth-feedback';
    mensagem.setAttribute('role', 'status');
    mensagem.setAttribute('aria-live', 'polite');
    mensagem.hidden = true;
    form.prepend(mensagem);

    function avisar(texto, tipo = 'erro') {
      mensagem.textContent = texto;
      mensagem.className = `auth-feedback auth-feedback--${tipo}`;
      mensagem.hidden = false;
    }

    async function respostaJson(resposta) {
      try {
        return await resposta.json();
      } catch {
        return {};
      }
    }

    // Solicita o código de recuperação
    solicitar.addEventListener('click', async () => {
      const valorEmail = email.value.trim().toLowerCase();

      if (!email.reportValidity() || !valorEmail) return;

      solicitar.disabled = true;
      const textoOriginal = solicitar.textContent;
      solicitar.textContent = 'Solicitando...';
      mensagem.hidden = true;

      try {
        const resposta = await fetch(`${API}/auth/solicitar-recuperacao`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: valorEmail
          })
        });

        const dados = await respostaJson(resposta);

        if (!resposta.ok) {
          throw new Error(dados.mensagem || 'Não foi possível solicitar o código.');
        }

        avisar(
          dados.mensagem || 'Confira o código de recuperação.',
          'sucesso'
        );

        codigo.focus();

      } catch (erro) {
        avisar(
          erro instanceof TypeError
            ? 'Não foi possível conectar ao servidor. Ligue a API Node.js.'
            : erro.message
        );
      } finally {
        solicitar.disabled = false;
        solicitar.textContent = textoOriginal;
      }
    });

    // Redefine a senha
    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      if (!form.reportValidity()) return;

      const payload = {
        email: email.value.trim().toLowerCase(),
        codigo: codigo.value.trim(),
        novaSenha: senha.value
      };

      if (!/^\d{6}$/.test(payload.codigo)) {
        avisar('O código precisa ter 6 números.');
        codigo.focus();
        return;
      }

      salvar.disabled = true;
      const textoOriginal = salvar.textContent;
      salvar.textContent = 'Salvando...';
      mensagem.hidden = true;

      try {
        const resposta = await fetch(`${API}/auth/redefinir-senha`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        const dados = await respostaJson(resposta);

        if (!resposta.ok) {
          throw new Error(dados.mensagem || 'Não foi possível redefinir a senha.');
        }

        avisar(
          `${dados.mensagem} Redirecionando para o login...`,
          'sucesso'
        );

        form.reset();

        window.setTimeout(() => {
          window.location.href = '../cadastro_cliente/cadastro.html';
        }, 1800);

      } catch (erro) {
        avisar(
          erro instanceof TypeError
            ? 'Não foi possível conectar ao servidor. Ligue a API Node.js.'
            : erro.message
        );
      } finally {
        salvar.disabled = false;
        salvar.textContent = textoOriginal;
      }
    });
  });
})();
