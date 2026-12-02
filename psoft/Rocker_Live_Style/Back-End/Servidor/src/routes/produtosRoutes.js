const express = require('express');

const router = express.Router();

const ProdutoController = require('../controllers/produtosController');

router.get('produto/', ProdutoController.listarTudo);          
router.get('produto/:id', ProdutoController.buscarPorId); 
router.post('produto/', ProdutoController.criar);         
router.put('produto/:id', ProdutoController.atualizar);  
router.delete('produto/:id', ProdutoController.excluir);  


module.exports = router;