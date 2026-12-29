package org.locadora.locadora_api.service;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.locadora.locadora_api.seguranca.LimiteDeTentativas;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AutenticacaoService {

    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;
    private final LimiteDeTentativas limite;
    private final String hashFalso;

    public AutenticacaoService(UsuarioRepository repository, PasswordEncoder encoder, LimiteDeTentativas limite) {
        this.repository = repository;
        this.encoder = encoder;
        this.limite = limite;
        this.hashFalso = encoder.encode("login inexistente");
    }

    public Usuario autenticar(String login, String senha, String ip) {
        if (login == null || senha == null) {
            throw RegraNegocioException.invalido("Informe login e senha.");
        }
        limite.verificar(ip, login);

        Usuario usuario = repository.findByLogin(login).orElse(null);
        // Compara mesmo quando o login não existe: sem isso, a resposta mais
        // rápida revelaria quais logins são válidos.
        boolean confere = encoder.matches(senha, usuario == null ? hashFalso : usuario.getSenha());
        if (usuario == null || !confere) {
            limite.registrarFalha(ip, login);
            throw new RegraNegocioException(HttpStatus.UNAUTHORIZED, "Usuário ou senha incorretos.");
        }
        limite.limpar(ip, login);
        return usuario;
    }
}
