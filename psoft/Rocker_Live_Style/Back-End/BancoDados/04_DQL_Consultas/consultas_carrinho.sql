SELECT
    ic.id_item_carrinho,
    p.nome_produto,
    ic.quantidade,
    ic.preco_unitario,
    (ic.quantidade * ic.preco_unitario) AS subtotal
FROM itens_carrinho ic
INNER JOIN produtos p
    ON ic.id_produto = p.id_produto
WHERE ic.id_carrinho = 1;