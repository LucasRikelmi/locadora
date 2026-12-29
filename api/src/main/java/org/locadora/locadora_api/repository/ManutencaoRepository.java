package org.locadora.locadora_api.repository;

import org.locadora.locadora_api.model.Manutencao;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ManutencaoRepository extends JpaRepository<Manutencao, Long> {
}
