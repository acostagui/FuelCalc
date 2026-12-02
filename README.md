# FuelCalc

Aplicação web/mobile-first para cálculo de custos de viagem (veículos Flex e Monocombustível), gestão de veículos e histórico de gastos.

## Estrutura do Projeto

- [`front/`](./front) — Frontend em **Angular 22**, TypeScript, Standalone Components, Signals e Tailwind CSS / SCSS.
- [`back/`](./back) — Diretório preparado para a futura API REST de persistência.

## Como rodar o Frontend

```bash
cd front
npm install
npm start
```

A aplicação ficará disponível em `http://localhost:4200/`.

### Build e Testes

```bash
cd front
npm run build
npm test -- --watch=false
```
