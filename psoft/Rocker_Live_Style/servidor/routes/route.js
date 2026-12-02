const express = require('express');

const router = express.Router();

const ProdutoController = require('../controllers/produto');

router.get('produto/', ProdutoController.listar)

router.get('produto/', ProdutoController.listar);          
router.get('produto/:id', ProdutoController.buscarPorId); 
router.post('produto/', ProdutoController.criar);         
router.put('produto/:id', ProdutoController.atualizar);  
router.delete('produto/:id', ProdutoController.excluir);  


module.exports = router;