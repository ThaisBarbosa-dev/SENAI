const base = require('../config/database');

const ProdutoModel ={
    async listar(){
        const [linha] = await base.query(
            'SELECT id_produto, nome_produto, tipo, preco, estoque FROM produto ORDER BY id_produto DESC'
        );
        return linha;
    },

    async buscarId(id){
        const [linha] = await base.query(
            'SELECT id_produto, id_categoria, nome_produto, nome, estoque',
            [id_produto]
        )
    },

    async criar(produto) {
        const { nome_produto,preco, estoque } = produto; 
        const [resultado] = await db.query(
            'INSERT INTO produtos (nome_produto, preco, estoque) VALUES (?, ?, ?)',
            [nome_produto, preco || null, estoque] 
        );
        return resultado.insertId; 
    },

    async atualizar(id, produto) {
        const { nome_produto,preco, estoque } = produto;
        const [resultado] = await base.query(
            'UPDATE produtos SET nome_produto = ?, preco = ?, estoque = ? WHERE id = ?',
            [nome_produto, preco || null, estoque, id_produto] 
        );
        return resultado.affectedRows; 
    },

    async excluir(id){
        const [resultado] = await base.query(
            'DELETE FROM produto WHERE id_produto = ?',
            [id]

        );
        return resultado.effectedRows;
    
    }

    
}

module.exports = ProdutoModel;