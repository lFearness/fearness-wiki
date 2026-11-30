# Navegação responsiva — 0.7

- Celulares, tablets e telas largas de toque: três colunas iguais, com espaçamento e tipografia adaptativos, área máxima das abas de 660 px e margens simétricas inclusive com áreas seguras. A barra continua ocupando toda a largura disponível e permanece sticky.
- Desktop: palco, coluna de conteúdo, estilos e dimensões originais em espaços amplos preservados. Trilhos laterais simétricos centralizam Poder na coluna de leitura. Quando a largura interna fica abaixo de 600 px, os botões compactam proporcionalmente para permanecer em uma linha.
- Selecionar uma aba não desloca a barra quando não há overflow. A posição sticky do selo usa a altura real da navegação, já medida pelo ResizeObserver existente.
- O critério de escolha entre layouts (1000 px e mouse/hover) e as regras de estados, gestos e mídias permanecem os mesmos.

Validação: Chromium com CSS original e marcação de navegação isolada, 14 combinações de largura, altura e layout, de 280 a 1920 px. Centro de Poder com erro inferior a 0,02 px e ausência de overflow horizontal nos botões e na barra. 16 testes automatizados e 82 referências de mídia aprovados no projeto reunido. A imagem demonstrativa usa a barra isolada e fonte disponível no ambiente. O build completo e os gestos no React real ainda precisam de teste local.
