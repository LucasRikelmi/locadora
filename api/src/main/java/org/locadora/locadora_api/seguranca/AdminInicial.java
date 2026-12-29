package org.locadora.locadora_api.seguranca;

import org.locadora.locadora_api.model.Perfil;
import org.locadora.locadora_api.model.Usuario;
import org.locadora.locadora_api.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// Banco vazio não tem quem crie o primeiro usuário. A senha vem do ambiente e
// nunca do código; depois que existe qualquer usuário, isto não faz nada.
@Component
public class AdminInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);

    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;
    private final String login;
    private final String senha;

    public AdminInicial(UsuarioRepository repository, PasswordEncoder encoder,
                        @Value("${locadora.admin.login}") String login,
                        @Value("${locadora.admin.senha}") String senha) {
        this.repository = repository;
        this.encoder = encoder;
        this.login = login;
        this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.count() > 0) return;
        if (senha.isBlank()) {
            log.warn("Nenhum usuário cadastrado. Defina ADMIN_SENHA para criar o primeiro administrador.");
            return;
        }
        Usuario admin = new Usuario(login);
        admin.setNome("Administrador");
        admin.setSenha(encoder.encode(senha));
        admin.setPerfil(Perfil.ADMIN);
        repository.save(admin);
        log.info("Administrador inicial criado.");
    }
}
