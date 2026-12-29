package org.locadora.locadora_api.seguranca;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.locadora.locadora_api.PostgresDeTeste;
import org.locadora.locadora_api.model.*;
import org.locadora.locadora_api.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresDeTeste.class)
class PermissoesTest {

    private static final String SENHA = "senha-de-teste";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired PasswordEncoder encoder;
    @Autowired TokenService tokens;
    @Autowired UsuarioRepository usuarios;
    @Autowired ClienteRepository clientes;
    @Autowired VeiculoRepository veiculos;
    @Autowired ModeloRepository modelos;
    @Autowired CategoriaRepository categorias;

    String sufixo;

    @BeforeEach
    void preparar() {
        sufixo = Long.toString(System.nanoTime(), 36);
    }

    private Usuario criar(Perfil perfil) {
        Usuario u = new Usuario(perfil.name().toLowerCase() + System.nanoTime());
        u.setNome("Pessoa " + perfil);
        u.setCpf("000.000.000-00");
        u.setSenha(encoder.encode(SENHA));
        u.setPerfil(perfil);
        return usuarios.save(u);
    }

    private MockHttpServletRequestBuilder como(Usuario u, MockHttpServletRequestBuilder req) {
        return req.header("Authorization", "Bearer " + tokens.gerar(u).valor());
    }

    private static MockHttpServletRequestBuilder corpo(MockHttpServletRequestBuilder req, String json) {
        return req.contentType(MediaType.APPLICATION_JSON).content(json);
    }

    private static String credenciais(String login, String senha) {
        return "{\"login\":\"" + login + "\",\"senha\":\"" + senha + "\"}";
    }

    @ParameterizedTest
    @ValueSource(strings = {"/usuarios", "/clientes", "/veiculos", "/contratos", "/marcas", "/modelos", "/categorias", "/financeiro", "/auth/eu"})
    void semTokenNadaAbre(String rota) throws Exception {
        mvc.perform(get(rota)).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.erro").exists());
    }

    @Test
    void tokenAdulteradoEhRecusado() throws Exception {
        String token = tokens.gerar(criar(Perfil.ADMIN)).valor();
        String[] partes = token.split("\\.");
        String assinatura = (partes[2].charAt(0) == 'A' ? "B" : "A") + partes[2].substring(1);
        mvc.perform(get("/clientes").header("Authorization", "Bearer " + partes[0] + "." + partes[1] + "." + assinatura))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginDevolveTokenQueFunciona() throws Exception {
        Usuario u = criar(Perfil.OPERADOR);
        String resposta = mvc.perform(corpo(post("/auth/login"), credenciais(u.getLogin(), SENHA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.perfil").value("OPERADOR"))
                .andExpect(jsonPath("$.usuario.senha").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        String token = json.readTree(resposta).get("token").asText();

        mvc.perform(get("/auth/eu").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.login").value(u.getLogin()));
    }

    @Test
    void bloqueiaDepoisDeCincoSenhasErradas() throws Exception {
        Usuario u = criar(Perfil.OPERADOR);
        String ip = "203.0.113.7";
        for (int i = 0; i < 5; i++) {
            mvc.perform(corpo(post("/auth/login"), credenciais(u.getLogin(), "errada")).with(r -> { r.setRemoteAddr(ip); return r; }))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(corpo(post("/auth/login"), credenciais(u.getLogin(), SENHA)).with(r -> { r.setRemoteAddr(ip); return r; }))
                .andExpect(status().isTooManyRequests());
        // De outro IP a conta continua acessível: o atacante não tranca o dono.
        mvc.perform(corpo(post("/auth/login"), credenciais(u.getLogin(), SENHA)))
                .andExpect(status().isOk());
    }

    @ParameterizedTest
    @CsvSource({
            "OPERADOR, GET,    /usuarios,             403",
            "GESTOR,   GET,    /usuarios,             403",
            "ADMIN,    GET,    /usuarios,             200",
            "OPERADOR, POST,   /categorias,           403",
            "GESTOR,   POST,   /categorias,           200",
            "OPERADOR, DELETE, /clientes/999999,      403",
            "GESTOR,   DELETE, /clientes/999999,      200",
            "OPERADOR, PUT,    /veiculos/9999/liberar, 403",
            "GESTOR,   PUT,    /veiculos/9999/liberar, 404",
            "OPERADOR, GET,    /veiculos,             200",
            "OPERADOR, GET,    /financeiro,           403",
            "GESTOR,   GET,    /financeiro,           200",
            "GESTOR,   GET,    /financeiro?meses=99,  400",
            "OPERADOR, GET,    /financeiro/movimentos?de=2026-01-01&ate=2026-01-31, 403",
            "GESTOR,   GET,    /financeiro/movimentos?de=2026-01-01&ate=2026-01-31, 200",
            "GESTOR,   GET,    /financeiro/movimentos?de=ontem&ate=2026-01-31, 400",
    })
    void cadaPerfilSoFazOQuePode(Perfil perfil, String metodo, String rota, int esperado) throws Exception {
        MockHttpServletRequestBuilder req = corpo(request(HttpMethod.valueOf(metodo), rota), "{\"nome\":\"X\",\"valorDiaria\":10}");
        mvc.perform(como(criar(perfil), req)).andExpect(status().is(esperado));
    }

    @Test
    void usuarioExcluidoPerdeOAcessoNaHora() throws Exception {
        Usuario u = criar(Perfil.ADMIN);
        MockHttpServletRequestBuilder req = como(u, get("/clientes"));
        mvc.perform(req).andExpect(status().isOk());
        usuarios.delete(u);
        mvc.perform(como(u, get("/clientes"))).andExpect(status().isUnauthorized());
    }

    @Test
    void adminNaoExcluiNemRebaixaASiMesmo() throws Exception {
        Usuario admin = criar(Perfil.ADMIN);
        mvc.perform(como(admin, delete("/usuarios/" + admin.getId()))).andExpect(status().isConflict());
        mvc.perform(como(admin, corpo(post("/usuarios"),
                "{\"id\":" + admin.getId() + ",\"login\":\"" + admin.getLogin() + "\",\"perfil\":\"OPERADOR\"}")))
                .andExpect(status().isConflict());
    }

    @Test
    void senhaCurtaEhRecusadaESenhaNuncaVoltaNoJson() throws Exception {
        Usuario admin = criar(Perfil.ADMIN);
        mvc.perform(como(admin, corpo(post("/usuarios"), "{\"login\":\"n" + sufixo + "\",\"senha\":\"123\",\"perfil\":\"OPERADOR\"}")))
                .andExpect(status().isBadRequest());
        mvc.perform(como(admin, corpo(post("/usuarios"), "{\"login\":\"n" + sufixo + "\",\"senha\":\"12345678\",\"perfil\":\"OPERADOR\"}")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.senha").doesNotExist());
        assertThat(usuarios.findByLogin("n" + sufixo).orElseThrow().getSenha()).startsWith("$2");
    }

    @Test
    void contratoFicaNoNomeDeQuemEstaLogadoEOperadorNaoDaDesconto() throws Exception {
        Usuario operador = criar(Perfil.OPERADOR);
        Usuario outro = criar(Perfil.GESTOR);
        Cliente cliente = clientes.save(new Cliente("Cliente", "123"));
        Veiculo veiculo = novoVeiculo();

        String pedido = """
                {"cliente":{"id":%d},"funcionario":{"id":%d},
                 "listaLocacao":[{"veiculo":{"id":%d},"dataRetirada":"2026-01-01T10:00:00","dataDevolucao":"2026-01-03T10:00:00"}]}
                """.formatted(cliente.getId(), outro.getId(), veiculo.getId());
        String resposta = mvc.perform(como(operador, corpo(post("/contratos"), pedido)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.funcionario.id").value(operador.getId()))
                .andExpect(jsonPath("$.funcionario.cpf").doesNotExist())
                .andExpect(jsonPath("$.valorTotal").value(200.0))
                .andReturn().getResponse().getContentAsString();
        long id = json.readTree(resposta).get("id").asLong();

        // A listagem carrega as relações em lote e precisa trazê-las completas.
        mvc.perform(como(operador, get("/contratos"))).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].cliente.nome").value("Cliente"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].funcionario.nome").value(operador.getNome()))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].listaLocacao[0].veiculo.placa").value(veiculo.getPlaca()));

        String comDesconto = "{\"tipoPagamento\":\"PIX\",\"valorTotalFinal\":1,\"temAvaria\":true}";
        mvc.perform(como(operador, corpo(put("/contratos/" + id + "/encerrar"), comDesconto))).andExpect(status().isForbidden());
        mvc.perform(como(outro, corpo(put("/contratos/" + id + "/encerrar"), comDesconto))).andExpect(status().isOk());

        // Voltou com avaria: fica em manutenção até um gestor liberar.
        assertThat(veiculos.findById(veiculo.getId()).orElseThrow().getStatus()).isEqualTo(StatusVeiculo.MANUTENCAO);
        mvc.perform(como(outro, put("/veiculos/" + veiculo.getId() + "/liberar")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DISPONIVEL"));
    }

    @ParameterizedTest
    @CsvSource({"http://localhost:5173, 200", "https://site-malicioso.example, 403"})
    void corsSoAceitaOrigemConfigurada(String origem, int esperado) throws Exception {
        mvc.perform(options("/clientes").header("Origin", origem)
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization"))
                .andExpect(status().is(esperado));
    }

    private Veiculo novoVeiculo() {
        Categoria categoria = new Categoria();
        categoria.setNome("Hatch");
        categoria.setValorDiaria(new BigDecimal("100.00"));
        Modelo modelo = new Modelo();
        modelo.setNome("Modelo");
        modelo.setCategoria(categorias.save(categoria));
        Veiculo v = new Veiculo();
        v.setPlaca("T" + sufixo);
        v.setKm(10);
        v.setStatus(StatusVeiculo.DISPONIVEL);
        v.setModelo(modelos.save(modelo));
        return veiculos.save(v);
    }
}
