package org.locadora.locadora_api.controller;

import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.service.UsuarioService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    // A senha é WRITE_ONLY no JSON: esta listagem não a expõe.
    @GetMapping
    public List<Usuario> listar() {
        return service.listar();
    }

    @PostMapping
    public Usuario salvar(@RequestBody Usuario usuario, @AuthenticationPrincipal Usuario logado) {
        return service.salvar(usuario, logado);
    }

    @DeleteMapping("/{id}")
    public void deletar(@PathVariable Long id, @AuthenticationPrincipal Usuario logado) {
        service.excluir(id, logado);
    }
}
