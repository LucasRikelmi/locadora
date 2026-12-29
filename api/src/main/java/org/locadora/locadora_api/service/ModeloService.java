package org.locadora.locadora_api.service;

import org.locadora.locadora_api.model.Modelo;
import org.locadora.locadora_api.repository.ModeloRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ModeloService {

    private final ModeloRepository repository;

    public ModeloService(ModeloRepository repository) {
        this.repository = repository;
    }

    public List<Modelo> listar() {
        return repository.findAll();
    }

    public Modelo salvar(Modelo modelo) {
        return repository.save(modelo);
    }

    public void excluir(Long id) {
        repository.deleteById(id);
    }
}
