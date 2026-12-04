USE loja_rockstyle;

SELECT
    p.id_produto,
    c.nome_categoria,
    p.nome_produto,
    p.preco,
    p.estoque,
    dr.tamanho,
    em.descricao_moda,
    di.personalizacao
FROM produtos p

INNER JOIN categorias c
    ON p.id_categoria = c.id_categoria

LEFT JOIN detalhes_roupas dr
    ON p.id_produto = dr.id_produto

LEFT JOIN estilos_moda em
    ON dr.id_moda = em.id_moda

LEFT JOIN detalhes_instrumentos di
    ON p.id_produto = di.id_produto;