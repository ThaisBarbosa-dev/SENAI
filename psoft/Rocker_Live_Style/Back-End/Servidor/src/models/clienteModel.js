
"use strict";

const { pool } = require("../config/database");

const ClienteModel = {

    // BUSCAR CLIENTE PELO E-MAIL OU CPF
    async buscarPorEmailOuCpf(email, cpf) {
        const [clientes] = await pool.execute(`
            SELECT id_cliente
            FROM clientes
            WHERE email = ? OR cpf = ?
            LIMIT 1
        `, [email, cpf]);

        return clientes[0] || null;
    },


    // BUSCAR CLIENTE PELO E-MAIL COM SENHA
    async buscarPorEmailComSenha(email) {
        const [clientes] = await pool.execute(`
            SELECT
                id_cliente,
                nome_cliente,
                email,
                senha_hash
            FROM clientes
            WHERE email = ?
            LIMIT 1
        `, [email]);

        return clientes[0] || null;
    },


    // BUSCAR CLIENTE PELO ID
    async buscarPorId(id) {
        const [clientes] = await pool.execute(`
            SELECT
                id_cliente,
                nome_cliente,
                cpf,
                email,
                telefone,
                endereco,
                cep,
                tipo_usuario
            FROM clientes
            WHERE id_cliente = ?
            LIMIT 1
        `, [id]);

        return clientes[0] || null;
    },


    // LISTAR TODOS OS CLIENTES
    async listarTodos() {
        const [clientes] = await pool.execute(`
            SELECT
                id_cliente,
                nome_cliente,
                cpf,
                email,
                telefone,
                endereco,
                cep,
                tipo_usuario
            FROM clientes
            ORDER BY id_cliente DESC
        `);

        return clientes;
    },


    // CADASTRAR CLIENTE
    async criar(cliente) {
        const {
            nome_cliente,
            cpf,
            email,
            telefone,
            endereco,
            cep,
            senha_hash
        } = cliente;

        const [resultado] = await pool.execute(`
            INSERT INTO clientes (
                nome_cliente,
                cpf,
                email,
                telefone,
                endereco,
                cep,
                senha_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            nome_cliente,
            cpf,
            email,
            telefone || null,
            endereco,
            cep || null,
            senha_hash
        ]);

        return resultado.insertId;
    },


    // ATUALIZAR PERFIL DO CLIENTE
    async atualizarPerfil(id, dados) {
        const {
            nome_cliente,
            telefone,
            endereco,
            cep
        } = dados;

        const [resultado] = await pool.execute(`
            UPDATE clientes
            SET
                nome_cliente = ?,
                telefone = ?,
                endereco = ?,
                cep = ?
            WHERE id_cliente = ?
        `, [
            nome_cliente,
            telefone || null,
            endereco,
            cep || null,
            id
        ]);

        return resultado.affectedRows;
    }

};

module.exports = ClienteModel;
