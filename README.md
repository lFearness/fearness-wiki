# Fearness React — 0.7.0-rc.1

**Publicação automática:** siga [o guia do GitHub Pages](docs/publicacao-github-pages.md). O workflow `.github/workflows/deploy.yml` compila, valida e publica na branch padrão.

Refinamento de navegação: [centralização responsiva das abas](docs/navegacao-responsiva.md).

Atualização de experiência e desempenho: consulte [docs/experiencia-0.7.md](docs/experiencia-0.7.md) para mudanças, validação e limitações. Os três ZIPs constituem a versão completa.

# Fearness — React + Vite | atualizações pós-React

Versão **0.6.0-rc.1**. Base: fase 5 com mídias, validada pelo usuário antes desta atualização. Integra as alterações acumuladas 01–12 e as novas regras para celular/tablet e computador. O site oficial não foi publicado ou alterado remotamente.

## Executar no VS Code

Extraia o ZIP em uma pasta nova (todas as mídias já estão em `public/assets`). Abra a pasta que contém `package.json` e execute:

```sh
npm install
npm run verify:assets
npm test
npm run dev
```

Abra a URL Local apresentada pelo Vite. Requer Node.js compatível com Vite 7 (por exemplo, Node 22.12+). Para publicação automática, envie o projeto-fonte ao GitHub conforme o guia acima. O workflow gera e publica apenas `dist/`. Para publicação manual, gere `dist/` com `npm run build`, valide com `npm run verify:dist` e publique seu conteúdo. O caminho base relativo e o versionamento de cache são mantidos. Não use `legacy/` nem abra o HTML diretamente para testar a aplicação React.

## Mudanças

- Desktop: oito estados do corpo, selos/excedente e olhos convencionais/da máscara independentes das abas. Transições animadas, reversos e sobreposições com mapas de quadros; Rupture tem prioridade apenas quando as duas condições de ativação estão atendidas.
- Desktop: sem imagem facial sobreposta. Passe o mouse sobre o próprio rosto no corpo para abrir o vídeo facial correspondente; Enter/Espaço abre e Esc fecha. Um decodificador facial em uso, liberado quando o zoom termina. Canvas atualizado por quadro apresentado, em resolução física; preloads de decodificadores ocultos foram suprimidos.
- Celular/tablet: três abas, corpos integrados às páginas (não fixos). Personagem alterna Normal/Reserva/Sobrecarga com os olhos de Poder. Transformação exibe o corpo Rupture de início, com três variantes comandadas pelos olhos da máscara. Botões “Ver Fearness” e “Ver Forsaken Rupture” levam ao corpo. Selos continuam como demonstração independente. Não há transições entre corpos nem corpos sem selos no celular.
- Ambos: recolhimento dos blocos pelo complemento, preservando controles e seleção de texto; ajuste de enquadramento dos olhos da máscara; novas mídias e loops; olhos mais roxos no clipe convencional de Sobrecarga.

## Arquivos principais

- `src/systems/visualState.js`: seleção de estados; `stageRoutes.js`: rotas e inversões.
- `src/systems/StageController.js`: controlador de vídeo desktop, independente da renderização React.
- `src/systems/StageHqRenderer.js`, `StageZoom.js`: nitidez, reprodução e zoom.
- `src/systems/data/bodyOverlayMap.json`: mapas de pose/movimento recalculados a 10 amostras/s, com tempos em segundos.
- `src/content/stage.js`: lista única dos 20 arquivos corporais, 8 posters e rostos correspondentes.
- `src/layouts/mobile/` e `src/layouts/desktop/`: árvores independentes.
- `docs/atualizacoes-pos-react.md`: decisões, validação e limitações atuais; `docs/manifesto-midias-final.json`: inspeção das mídias.
- `legacy/`: referência anterior à migração, não utilizada na execução.

## Validação de produção

```sh
npx playwright install chromium
npm run test:e2e
npm run preview
```

O teste e2e usa o build e as mídias originais; verifica os novos comportamentos em desktop, celular e tablet. A equivalência visual, as pausas entre transições e a taxa efetiva de quadros com zoom devem ser conferidas em hardware real. Neste ambiente, o acesso ao registry do npm foi bloqueado; o build Vite completo e o teste e2e não foram executados. Os testes de lógica, a inspeção sintática JS/JSX, a inspeção ffprobe, as referências de mídia e um teste isolado dos controladores em Chromium foram executados. O teste isolado usou clipes sintéticos leves; não comprova desempenho com os vídeos reais. Confira `docs/atualizacoes-pos-react.md`.
