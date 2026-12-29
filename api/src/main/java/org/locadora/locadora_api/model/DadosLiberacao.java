package org.locadora.locadora_api.model;

import java.math.BigDecimal;

/** O que foi feito na oficina e quanto custou. Sem custo, nenhuma despesa é registrada. */
public record DadosLiberacao(String descricao, BigDecimal custo) {}
