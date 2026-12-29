# Roadmap

## 1. API segura
- [x] Login com JWT, perfis de acesso e limite de tentativas
- [x] CORS restrito e segredos fora do código
- [x] Migrações com Flyway
- [x] Docker, Docker Compose e CI
- [x] Testes de permissão em PostgreSQL real

## 2. Front-end
- [x] React, TypeScript, Vite, Tailwind e shadcn/ui
- [x] Login, agenda, frota, locação, contratos e devolução
- [x] Financeiro, relatórios em PDF e CSV e impressão do contrato
- [ ] Clientes, usuários e cadastro de marca, modelo e categoria
- [x] Testes das regras do front e de ponta a ponta do fluxo de locação

## 3. Publicação
- [x] Servidor na nuvem com HTTPS, API e PostgreSQL
- [x] Dados fictícios da demonstração
- [x] Restauração diária da demonstração
- [ ] Backup do banco e teste de restauração
- [ ] Deploy automático a partir da `main`

## 4. Evolução
- [x] Fim das consultas N+1 na lista de contratos
- [ ] Paginação
- [ ] Documentação OpenAPI
