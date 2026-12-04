USE loja_rockstyle;

DELIMITER //

CREATE PROCEDURE confirmar_venda(
    IN p_id_venda INT
)
BEGIN
    DECLARE v_fim BOOLEAN DEFAULT FALSE;
    DECLARE v_id_produto INT;
    DECLARE v_quantidade INT;
    DECLARE v_status VARCHAR(30);
    DECLARE v_total_itens INT DEFAULT 0;

    DECLARE cur_itens CURSOR FOR
        SELECT id_produto, quantidade
        FROM itens_venda
        WHERE id_venda = p_id_venda;

    DECLARE CONTINUE HANDLER FOR NOT FOUND
        SET v_fim = TRUE;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT COUNT(*)
    INTO v_total_itens
    FROM itens_venda
    WHERE id_venda = p_id_venda;

    IF v_total_itens = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'A venda não possui itens.';
    END IF;

    SELECT status_venda
    INTO v_status
    FROM vendas
    WHERE id_venda = p_id_venda
    FOR UPDATE;

    IF v_status <> 'AGUARDANDO_PAGAMENTO' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'A venda não pode ser confirmada.';
    END IF;

    OPEN cur_itens;

    loop_itens: LOOP

        FETCH cur_itens
        INTO v_id_produto, v_quantidade;

        IF v_fim THEN
            LEAVE loop_itens;
        END IF;

        UPDATE produtos
        SET estoque = estoque - v_quantidade
        WHERE id_produto = v_id_produto
          AND estoque >= v_quantidade;

        IF ROW_COUNT() = 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Estoque insuficiente.';
        END IF;

        INSERT INTO movimentacoes_estoque (
            id_produto,
            id_venda,
            tipo_movimentacao,
            quantidade,
            descricao
        )
        VALUES (
            v_id_produto,
            p_id_venda,
            'SAIDA_VENDA',
            v_quantidade,
            'Baixa de estoque por confirmação de venda'
        );

    END LOOP;

    CLOSE cur_itens;

    UPDATE vendas
    SET status_venda = 'CONFIRMADA'
    WHERE id_venda = p_id_venda;

    COMMIT;

END//

DELIMITER ;

--back-end executar- CALL confirmar_venda(1);