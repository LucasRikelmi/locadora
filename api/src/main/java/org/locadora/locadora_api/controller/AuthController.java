package org.locadora.locadora_api.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.Perfil;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.locadora.locadora_api.seguranca.LimiteDeTentativas;
import org.locadora.locadora_api.seguranca.TokenService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record Credenciais(String login, String senha) {}

    public record UsuarioLogado(Long id, String nome, String login, Perfil perfil) {
        static UsuarioLogado de(Usuario u) {
            return new UsuarioLogado(u.getId(), u.getNome(), u.getLogin(), u.getPerfil());
        }
    }

    public record Sessao(String token, Instant expiraEm, UsuarioLogado usuario) {}

    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final LimiteDeTentativas limite;
    private final String hashFalso;

    public AuthController(UsuarioRepository repository, PasswordEncoder encoder,
                          TokenService tokens, LimiteDeTentativas limite) {
        this.repository = repository;
        this.encoder = encoder;
        this.tokens = tokens;
        this.limite = limite;
        this.hashFalso = encoder.encode("login inexistente");
    }

    @PostMapping("/login")
    public Sessao login(@RequestBody Credenciais credenciais, HttpServletRequest requisicao) {
        if (credenciais.login() == null || credenciais.senha() == null) {
            throw RegraNegocioException.invalido("Informe login e senha.");
        }
        String ip = requisicao.getRemoteAddr();
        limite.verificar(ip, credenciais.login());

        Usuario usuario = repository.findByLogin(credenciais.login()).orElse(null);
        // Compara mesmo quando o login não existe: sem isso, a resposta mais
        // rápida revelaria quais logins são válidos.
        boolean confere = encoder.matches(credenciais.senha(), usuario == null ? hashFalso : usuario.getSenha());
        if (usuario == null || !confere) {
            limite.registrarFalha(ip, credenciais.login());
            throw new RegraNegocioException(HttpStatus.UNAUTHORIZED, "Usuário ou senha incorretos.");
        }
        limite.limpar(ip, credenciais.login());

        TokenService.Token token = tokens.gerar(usuario);
        return new Sessao(token.valor(), token.expiraEm(), UsuarioLogado.de(usuario));
    }

    @GetMapping("/eu")
    public UsuarioLogado eu(@AuthenticationPrincipal Usuario logado) {
        return UsuarioLogado.de(logado);
    }
}
