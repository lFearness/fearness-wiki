# Fase 15 — Integração e ajustes de interface (candidata)

## Base analisada
- React 01 fundo branco 0.7, 02 fundo branco 0.7.3 e 03 rostos 0.7.
- Atualização integrada V9 e correções acumuladas fase 6, rodada 2 fase 5, rodada 3 fase 4, aplicadas na ordem de dependência. As correções de interface da V9 foram recuperadas sem sobrescrever as correções mais recentes dos renderizadores de contingência. A versão exata publicada no GitHub não foi confirmada.
- Sistema modular aprovado na fase 14 (corpo fase 10, rosto fase 12.2.3, sincronização e otimização). O pacote de execução contém apenas recursos necessários, excluindo visualizadores e dados de depuração não utilizados.

## Alterações
- Estado visual React continua sendo a autoridade; o motor de corpo executa os percursos aprovados, com caminho obrigatório pela Rupture antes da Rupture Sobrecarga. A ampliação facial desktop apresenta o estado estável correspondente. No mobile os estados mudam diretamente e a miniatura facial é animada, podendo ser ampliada pelo toque. A miniatura e a ampliação usam o mesmo renderizador facial. Os renderizadores ficam pausados quando ocultos; o mobile libera a instância ao trocar de aba e após 12 s fora da área visível. O hover desktop mantém preparação antecipada condicional. Os clipes de dinamismo e selo permanecem independentes.
- Contingência: os vídeos antigos continuam presentes para erro ou indisponibilidade de WebGL, inclusive na ampliação facial. A aparência nesse modo pode ser diferente dos novos estados aprovados. O primeiro quadro usa poster durante o carregamento. O limite de preparação do corpo modular é 25 s; em erro, retorna ao renderizador anterior. O preloader deixa de baixar vídeos de corpo/rosto antigos quando o palco modular está ativo. A recuperação por estagnação do renderizador antigo foi mantida no fallback; não foi validada na nova composição.
- Carregamento: entrada só aparece se a preparação durar mais de 400 ms; animação de entrada 480 ms; quando aparece, permanece pelo menos 780 ms antes da saída. No celular título e subtítulo deslocam-se para a posição real em 680 ms; no desktop dissolução em 560 ms. Respeita redução de movimento. A entrada aguarda o poster e primeiro quadro modular por até 1,8 s após montagem do layout, com watchdog global de 10 s, sem bloquear indefinidamente o conteúdo.
- Mobile: abas sem quebra de palavra, com escala tipográfica responsiva e três colunas centralizadas; dimensionamento precisa ser confirmado em fontes reais.
- Desktop: expansão de quadrantes longos desloca a leitura até o cartão/painel quando não couber na área visível; fechamento retorna à posição inicial relativa ao cartão. A rolagem de 560 ms é cancelada por roda do mouse, toque, teclas de navegação ou mudança de aba. Painéis que já cabem não deslocam a tela. A grade dos grupos q0/q2/q3 permanece com três colunas ao expandir.
- SW: manifesto inclui diretório modular-v15, revisão baseada nos arquivos públicos, invalidação das versões antigas; limite 128 MiB mantido. Navegação começa em #t0 e atualiza o hash conforme a aba. Retirada dos controles Busca/Configuração/Exploração conforme V9 recuperada.

## Validação nesta entrega
- 82 referências estáticas de mídia presentes.
- 73 testes Node passaram, além das verificações do estado visual; teste antigo de velocidade dos clipes de contingência ajustado para incluir o multiplicador 1,55 já existente. Nenhuma velocidade dos clipes foi alterada.
- Novos testes: 64 pares de estados, correspondência facial e caminho intermediário; oito estados diretos mobile; cálculo da rolagem; recursos e estilos essenciais.
- Sintaxe dos módulos JS modificados verificada. Instalação local npm offline falhou por dependência Vite/plugin React não presente no cache. Build e teste WebGL real pendentes. Não publicar automaticamente antes de verificar em computador/celular. Os testes de lógica não substituem a avaliação visual da fonte, da área de hover, da rolagem real ou do carregamento.

## Conferência após extração
1. npm install; npm run verify:assets; npm test; npm run build; npm run verify:dist; npm run dev.
2. Desktop: testar transições/reversões, ampliação por hover, abertura de cartões curtos/longos, fechamento a partir da área de leitura e interrupção manual da rolagem. Conferir as três colunas.
3. Celular: confirmar Transformação em uma linha a 320, 360, 393 e 430 px; rostos em movimento e ampliação por toque; mudanças de aba e pausa de mídia fora da área visível.
4. Confirmar funcionamento independente dos dinamismos de olhos e selos, carregamento a frio e quente, cache, redução de movimento e contingência sem WebGL. Medir latência e FPS reais. Somente depois publicar.
