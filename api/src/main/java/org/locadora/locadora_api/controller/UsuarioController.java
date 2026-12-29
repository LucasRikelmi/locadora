package org.locadora.locadora_api.controller;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private static final int SENHA_MINIMA = 8;
    private static final int SENHA_MAXIMA_BYTES = 72; // limite do BCrypt

    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;

    public UsuarioController(UsuarioRepository repository, PasswordEncoder encoder) {
        this.encoder = encoder;
        this.repository = repository;
    }

    // A senha é WRITE_ONLY no JSON: esta listagem não a expõe.
    @GetMapping
    public List<Usuario> listar() {
        return repository.findAll();
    }

    @PostMapping
    @Transactional
    public Usuario salvar(@RequestBody Usuario usuario, @AuthenticationPrincipal Usuario logado) {
        if (usuario.getLogin() == null || usuario.getLogin().isBlank()) {
            throw RegraNegocioException.invalido("Informe o login.");
        }
        if (usuario.getPerfil() == null) {
            throw RegraNegocioException.invalido("Informe o perfil.");
        }
        if (logado.getId().equals(usuario.getId()) && usuario.getPerfil() != logado.getPerfil()) {
            throw RegraNegocioException.conflito("Você não pode mudar o próprio perfil.");
        }
        repository.findByLogin(usuario.getLogin())
                .filter(outro -> !outro.getId().equals(usuario.getId()))
                .ifPresent(outro -> { throw RegraNegocioException.conflito("Login já está em uso."); });

        boolean senhaVazia = usuario.getSenha() == null || usuario.getSenha().isBlank();
        if (usuario.getId() != null && senhaVazia) {
            // Edição sem nova senha: mantém a atual (antes era sobrescrita com null).
            Usuario atual = repository.findById(usuario.getId())
                    .orElseThrow(() -> RegraNegocioException.naoEncontrado("Usuário não encontrado."));
            usuario.setSenha(atual.getSenha());
        } else if (senhaVazia) {
            throw RegraNegocioException.invalido("Informe uma senha.");
        } else {
            validarSenha(usuario.getSenha());
            usuario.setSenha(encoder.encode(usuario.getSenha()));
        }
        return repository.save(usuario);
    }

    @DeleteMapping("/{id}")
    public void deletar(@PathVariable Long id, @AuthenticationPrincipal Usuario logado) {
        // Garante que sempre reste ao menos um administrador.
        if (logado.getId().equals(id)) {
            throw RegraNegocioException.conflito("Você não pode excluir o próprio usuário.");
        }
        repository.deleteById(id);
    }

    private static void validarSenha(String senha) {
        if (senha.length() < SENHA_MINIMA || senha.getBytes(StandardCharsets.UTF_8).length > SENHA_MAXIMA_BYTES) {
            throw RegraNegocioException.invalido("A senha precisa ter entre 8 e 72 caracteres.");
        }
    }
}
