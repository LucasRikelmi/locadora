package org.locadora.locadora_api.seguranca;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

// Freio contra força bruta no login. Conta falhas por IP + login (e não só por
// login, senão qualquer um bloquearia a conta de outra pessoa) e também por IP.
// Fica na memória: serve para uma instância. Com várias, iria para o Redis.
@Component
public class LimiteDeTentativas {

    private static final int MAX_POR_CONTA = 5;
    private static final int MAX_POR_IP = 30;
    private static final int MAX_CHAVES = 10_000;
    private static final Duration JANELA = Duration.ofMinutes(10);

    private record Falhas(int total, Instant fim) {}

    private final Map<String, Falhas> falhas = new ConcurrentHashMap<>();

    public void verificar(String ip, String login) {
        if (total(conta(ip, login)) >= MAX_POR_CONTA || total(ip) >= MAX_POR_IP) {
            throw new RegraNegocioException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas. Aguarde alguns minutos e tente de novo.");
        }
    }

    public void registrarFalha(String ip, String login) {
        if (falhas.size() >= MAX_CHAVES) {
            Instant agora = Instant.now();
            falhas.values().removeIf(f -> f.fim().isBefore(agora));
        }
        somar(conta(ip, login));
        somar(ip);
    }

    public void limpar(String ip, String login) {
        falhas.remove(conta(ip, login));
    }

    private int total(String chave) {
        Falhas f = falhas.get(chave);
        return f == null || f.fim().isBefore(Instant.now()) ? 0 : f.total();
    }

    private void somar(String chave) {
        Instant agora = Instant.now();
        falhas.merge(chave, new Falhas(1, agora.plus(JANELA)),
                (atual, nova) -> atual.fim().isBefore(agora) ? nova : new Falhas(atual.total() + 1, atual.fim()));
    }

    private static String conta(String ip, String login) {
        return ip + "|" + login;
    }
}
