package org.locadora.locadora_api.service;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
public class UsuarioService {

    private static final int SENHA_MINIMA = 8;
    private static final int SENHA_MAXIMA_BYTES = 72; // limite do BCrypt

    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;

    public UsuarioService(UsuarioRepository repository, PasswordEncoder encoder) {
        this.encoder = encoder;
        this.repository = repository;
    }

    // A senha é WRITE_ONLY no JSON: esta listagem não a expõe.
    public List<Usuario> listar() {
        return repository.findAll();
    }

    @Transactional
    public Usuario salvar(Usuario usuario, Usuario logado) {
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

    public void excluir(Long id, Usuario logado) {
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
