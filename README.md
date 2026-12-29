# Locadora

Sistema de locação de veículos: clientes, frota, contratos, devolução e pagamento.

**Stack:** Java 17, Spring Boot 3, Spring Security, PostgreSQL 16, Flyway, Docker, JUnit 5 e Testcontainers. No front, React 19, TypeScript, Vite, Tailwind, shadcn/ui, TanStack Query e Playwright. O que falta está no [roadmap](docs/ROADMAP.md).

```mermaid
flowchart LR
  F[Front-end React<br/>servido pelo Caddy] -->|JSON + JWT| A[API Spring Boot]
  A -->|JPA| D[(PostgreSQL)]
  M[Flyway] -->|migrações| D
```

## Rodar

Precisa de Docker.

```bash
cp .env.example .env   # preencha DB_PASSWORD e JWT_SECRET
docker compose up --build
```

Abra `http://localhost:8000`. Com `PERFIL=demo` no `.env`, o banco já vem com dados fictícios e dois usuários, `operador` e `gestor`, ambos com a senha `locadora-demo`. Essa senha é pública: não use o perfil `demo` com dados reais.

Sem o perfil `demo`, defina `ADMIN_SENHA` para criar o usuário `admin` na primeira subida.

Para mexer no front com recarga automática, deixe a API no ar e rode:

```bash
cd web && npm install && npm run dev   # http://localhost:5173
```

## Produção

A demonstração fica em [locadora.lucasrikelmi.dev](https://locadora.lucasrikelmi.dev): máquina Arm de 1 GB e PostgreSQL gerenciado na Azure. O banco só aceita conexões da rede interna, e a máquina só expõe as portas 80 e 443.

Na máquina, com os segredos em `/opt/locadora/.env`, `sudo producao/publicar.sh` constrói e sobe a versão. `producao/restaurar-demo.sh` recria os dados fictícios todo dia, às 7h UTC.

## Testes

```bash
cd api && ./mvnw test        # API
cd web && npm test           # regras do front
cd web && npx playwright test  # fluxo completo no navegador, com a demo no ar
```

Os testes da API sobem um PostgreSQL em contêiner, com as mesmas migrações da aplicação. Por isso, também precisam de Docker.

## Arquitetura

MVC em camadas. Cada camada só conhece a de baixo:

| Camada | Pasta | Papel |
|---|---|---|
| View | `web/` | Telas em React. Conversa com a API por JSON |
| Controller | `controller/` | Recebe a requisição e devolve a resposta, sem regra de negócio |
| Service | `service/` | Regras de negócio e transações |
| Repository | `repository/` | Acesso ao banco |
| Model | `model/` | Entidades e enums |

`seguranca/` e `exception/` atendem todas as camadas.

## Permissões

| Ação | Operador | Gestor | Admin |
|---|---|---|---|
| Consultar frota, clientes e contratos | sim | sim | sim |
| Cadastrar cliente, abrir e encerrar contrato | sim | sim | sim |
| Cobrar menos que o valor do contrato | não | sim | sim |
| Cadastrar veículo, marca, modelo e categoria | não | sim | sim |
| Liberar veículo da manutenção | não | sim | sim |
| Ver o financeiro e emitir relatórios | não | sim | sim |
| Excluir registros | não | sim | sim |
| Gerenciar usuários | não | não | sim |

## Decisões

- **O mesmo carro não é alugado duas vezes.** A abertura do contrato trava o veículo com `SELECT ... FOR UPDATE`. Um teste dispara oito pedidos simultâneos e confere que só um vence. As travas seguem a ordem do id, para dois contratos com os mesmos carros não entrarem em deadlock.
- **O preço é calculado no servidor.** O valor enviado pelo cliente é ignorado.
- **O token identifica, mas não autoriza.** O JWT guarda só o id, e o perfil é lido do banco a cada requisição. Custa uma consulta por chave primária e, em troca, excluir ou rebaixar alguém vale na hora.
- **Relatório em PDF sai pela impressão do navegador.** A folha da tela é a mesma do papel, e o servidor de 1 GB não gera arquivo. O CSV usa ponto e vírgula e vírgula decimal, e neutraliza texto que o Excel leria como fórmula.
- **A receita entra no dia da devolução**, quando o pagamento é registrado. Em contrato com vários carros, ela é dividida pelo preço de cada locação.
- **Flyway no lugar de `ddl-auto=update`.** O esquema fica versionado e o Hibernate apenas confere se as entidades batem.
- **Testes em PostgreSQL, não em H2.** O comportamento das travas depende do banco.

- **O filtro de botões por perfil é só conveniência.** O front esconde o que o usuário não pode fazer, mas quem barra é a API.
- **O token fica no `sessionStorage`.** É legível por script, ao contrário de um cookie `HttpOnly`. A Content-Security-Policy, que só aceita scripts da própria origem, reduz esse risco.

## Limites conhecidos

- Um carro alugado não aceita reserva para depois da devolução.
- O limite de tentativas de login fica na memória, então vale para uma instância só.
- As listagens não têm paginação e carregam relações sob demanda (N+1).
- Trocar a senha não invalida os tokens já emitidos, que duram 1 hora.
