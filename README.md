# Locadora

Sistema de locação de veículos: clientes, frota, contratos, devolução e pagamento.

**Stack:** Java 17, Spring Boot 3, Spring Security, PostgreSQL 16, Flyway, Docker, JUnit 5 e Testcontainers. O front-end em React está no [roadmap](docs/ROADMAP.md).

```mermaid
flowchart LR
  F[Front-end React<br/>em construção] -->|JSON + JWT| A[API Spring Boot]
  A -->|JPA| D[(PostgreSQL)]
  M[Flyway] -->|migrações| D
```

## Rodar

Precisa de Docker.

```bash
cp .env.example .env   # preencha DB_PASSWORD, JWT_SECRET e ADMIN_SENHA
docker compose up --build
```

A API sobe em `http://localhost:8080`. Para entrar:

```bash
curl -X POST localhost:8080/auth/login -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"<ADMIN_SENHA>"}'
```

Use o `token` da resposta no cabeçalho `Authorization: Bearer <token>`.

## Testes

```bash
cd api && ./mvnw test
```

Os testes sobem um PostgreSQL em contêiner, com as mesmas migrações da aplicação. Por isso, também precisam de Docker.

## Arquitetura

MVC em camadas. Cada camada só conhece a de baixo:

| Camada | Pasta | Papel |
|---|---|---|
| View | front-end React | Telas. Conversa com a API por JSON |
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
| Excluir registros | não | sim | sim |
| Gerenciar usuários | não | não | sim |

## Decisões

- **O mesmo carro não é alugado duas vezes.** A abertura do contrato trava o veículo com `SELECT ... FOR UPDATE`. Um teste dispara oito pedidos simultâneos e confere que só um vence. As travas seguem a ordem do id, para dois contratos com os mesmos carros não entrarem em deadlock.
- **O preço é calculado no servidor.** O valor enviado pelo cliente é ignorado.
- **O token identifica, mas não autoriza.** O JWT guarda só o id, e o perfil é lido do banco a cada requisição. Custa uma consulta por chave primária e, em troca, excluir ou rebaixar alguém vale na hora.
- **Flyway no lugar de `ddl-auto=update`.** O esquema fica versionado e o Hibernate apenas confere se as entidades batem.
- **Testes em PostgreSQL, não em H2.** O comportamento das travas depende do banco.

## Limites conhecidos

- O limite de tentativas de login fica na memória, então vale para uma instância só.
- As listagens não têm paginação e carregam relações sob demanda (N+1).
- Trocar a senha não invalida os tokens já emitidos, que duram 1 hora.
