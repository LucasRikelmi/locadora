package org.locadora.locadora_api.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.locadora.locadora_api.model.Perfil;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.seguranca.TokenService;
import org.locadora.locadora_api.service.AutenticacaoService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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

    private final AutenticacaoService autenticacao;
    private final TokenService tokens;

    public AuthController(AutenticacaoService autenticacao, TokenService tokens) {
        this.autenticacao = autenticacao;
        this.tokens = tokens;
    }

    @PostMapping("/login")
    public Sessao login(@RequestBody Credenciais credenciais, HttpServletRequest requisicao) {
        Usuario usuario = autenticacao.autenticar(credenciais.login(), credenciais.senha(), requisicao.getRemoteAddr());
        TokenService.Token token = tokens.gerar(usuario);
        return new Sessao(token.valor(), token.expiraEm(), UsuarioLogado.de(usuario));
    }

    @GetMapping("/eu")
    public UsuarioLogado eu(@AuthenticationPrincipal Usuario logado) {
        return UsuarioLogado.de(logado);
    }
}
