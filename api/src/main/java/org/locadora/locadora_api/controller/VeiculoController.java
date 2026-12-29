package org.locadora.locadora_api.controller;

import org.locadora.locadora_api.model.DadosLiberacao;
import org.locadora.locadora_api.model.Veiculo;
import org.locadora.locadora_api.service.VeiculoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/veiculos")
public class VeiculoController {

    private final VeiculoService service;

    public VeiculoController(VeiculoService service) {
        this.service = service;
    }

    @GetMapping
    public List<Veiculo> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public Veiculo buscarPorId(@PathVariable Long id) {
        return service.buscarPorId(id);
    }

    @PostMapping
    public Veiculo salvar(@RequestBody Veiculo dados) {
        return service.salvar(dados);
    }

    @PutMapping("/{id}/liberar")
    public Veiculo liberarDaManutencao(@PathVariable Long id, @RequestBody(required = false) DadosLiberacao dados) {
        return service.liberarDaManutencao(id, dados);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
