package org.locadora.locadora_api.seguranca;

import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

import java.util.List;

// Troca o JWT válido pelo usuário atual do banco. Custa uma consulta por chave
// primária em cada requisição e, em troca, excluir alguém ou rebaixar o perfil
// vale na hora, sem esperar o token expirar.
@Component
public class UsuarioDoToken implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UsuarioRepository repository;

    public UsuarioDoToken(UsuarioRepository repository) {
        this.repository = repository;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Usuario usuario = repository.findById(Long.valueOf(jwt.getSubject()))
                .orElseThrow(() -> new InvalidBearerTokenException("Usuário não existe mais."));
        return new UsernamePasswordAuthenticationToken(usuario, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getPerfil())));
    }
}
