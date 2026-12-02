# Fase 15.27 — Ícone do site

## Objetivo
Substituir o favicon atual (rosto de Fearness) por um ícone mais simples e legível: a máscara da Rupture, sem fundo branco.

## Alterações incluídas
- `index.html`
  - troca do favicon principal para `./assets/img/favicon.ico`
  - adiciona fallback PNG `./assets/img/favicon-rupture-mask.png`
  - adiciona `apple-touch-icon` com a mesma arte
- `public/assets/img/favicon.ico`
- `public/assets/img/favicon-rupture-mask.png`
- `assets/img/favicon.ico`
- `assets/img/favicon-rupture-mask.png`

## Observação
Os arquivos foram incluídos tanto em `public/assets/img/` quanto em `assets/img/` para facilitar dois cenários:
1. atualização do projeto-fonte;
2. substituição direta na estrutura já publicada.
