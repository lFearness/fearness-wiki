# Handoff da versão candidata

## Antes de publicar

- Confirmado: 60 caminhos estáticos de mídia em `public/assets/`, usando `npm run verify:assets`.
- Validar build Vite real; conferir CSS em chunks distintos e caminhos relativos sob `/fearness-wiki/`.
- Executar `npm run test:e2e`; revisar as capturas PNG de cada aba no diretório `test-results/`. Os testes não constituem aprovação visual automática.
- Comparar, com os vídeos originais, o instante exato das transições do palco, a ampliação e correspondência de quadros do rosto, as imagens iniciais e o comportamento sob cliques muito rápidos. Reexecutar cenários anteriores com os arquivos reais.
- Confirmar toque, deslize horizontal (incluindo cancelamento vertical/multitoque), memória de rolagem, zoom, teclado, foco e tradução nos dois layouts.
- Confirmar que o SW entra em controle no build, que pedidos Range funcionam, que o cache anterior é invalidado ao alterar bytes de mídias, que não grava respostas HTML/206 como mídia completa, e que rede lenta e economia de dados não bloqueiam interações.
- Avaliar uso de memória e FPS em computador/celular/tablet reais; medir nitidez com diagnóstico antigo. Nenhuma melhoria de nitidez arbitrária foi feita.
- Só então publicar; novas variações corporais/faciais e nova lógica de seleção do palco são pós-migração.

## Observações

O pacote é um candidato de implementação, não a versão final aprovada. Os testes históricos de Claude (12 cenários do palco e 30 das transições) não foram reexecutados. A diferença temporal registrada na fase 3b permanece em aberto. O Service Worker foi testado quanto a funções puras de Range/chave, não em uma instalação real. A fila de carregamento foi testada quanto à ordenação dos recursos, não quanto ao tráfego real. Não há `dist/` fabricada nem mídia substituta.
