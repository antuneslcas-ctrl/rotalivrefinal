# Rota Livre — Mapa de Acessibilidade Urbana

Protótipo de um mapa colaborativo onde a comunidade registra e consulta a acessibilidade das ruas: rampas, calçadas, piso tátil, semáforos sonoros, banheiros adaptados, transporte, vagas PcD e obstáculos. Cada ponto é classificado como **Acessível**, **Parcial** ou **Barreira**.

## Funcionalidades

- Mapa interativo (OpenStreetMap) com marcadores coloridos por condição
- Índice de acessibilidade da região e resumo por condição
- Busca por rua/local e filtros por tipo e condição
- Detalhe de cada relato com botão "Também vi isso" para confirmar
- Novo relato: clique em "Relatar ponto", toque no mapa e preencha o formulário
- Layout responsivo (alternância Mapa/Lista no celular), fonte Atkinson Hyperlegible e navegação por teclado

## Tecnologias

TanStack Start (React 19), Tailwind CSS 4, Leaflet, Netlify Database (Postgres) com Drizzle ORM, hospedado na Netlify.

## Rodando localmente

```bash
pnpm install
netlify dev
```

O `netlify dev` emula o banco de dados da Netlify localmente. As migrações em `netlify/database/migrations/` (incluindo dados de exemplo na região da Av. Paulista) são aplicadas automaticamente nos deploys.

## Próximos passos possíveis

- Contas de usuário (Netlify Identity) para moderação e evitar confirmações duplicadas
- Upload de fotos dos relatos
- Busca de endereço (geocodificação) e "usar minha localização"
- Rotas acessíveis entre dois pontos
