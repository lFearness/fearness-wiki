# Validação das mídias pré-React

Pacote `fearness-midias-atuais-pre-react.zip`: 60 mídias incluídas sem recompressão. A verificação de caminhos foi ampliada para todo o código React. Todos os arquivos estão presentes.

## Vídeos

| Arquivo | Resolução | FPS | Quadros | Duração (s) | Decodificação integral |
|---|---|---:|---:|---:|---|
| corpo-frente.mp4 | 1440 × 2560 | 30 | 598 | 19.933 | OK |
| corpo-normal-sobrecarga.mp4 | 1440 × 2560 | 60 | 84 | 1.400 | OK |
| corpo-reserva.mp4 | 1440 × 2560 | 30 | 598 | 19.933 | OK |
| corpo-rupture.mp4 | 1440 × 2560 | 60 | 564 | 9.400 | OK |
| corpo-sobrecarga-normal.mp4 | 1440 × 2560 | 60 | 84 | 1.400 | OK |
| corpo-sobrecarga.mp4 | 1440 × 2560 | 30 | 285 | 9.500 | OK |
| mascara-normal-reserva.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| mascara-normal-sobrecarga.mp4 | 1124 × 840 | 60 | 90 | 1.500 | OK |
| mascara-reserva-normal.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| mascara-reserva-sobrecarga.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| mascara-sobrecarga-normal.mp4 | 1124 × 840 | 60 | 90 | 1.500 | OK |
| mascara-sobrecarga-reserva.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| olhos-normal-reserva.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| olhos-normal-sobrecarga.mp4 | 1124 × 840 | 60 | 90 | 1.500 | OK |
| olhos-reserva-normal.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| olhos-reserva-sobrecarga.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| olhos-sobrecarga-normal.mp4 | 1124 × 840 | 60 | 90 | 1.500 | OK |
| olhos-sobrecarga-reserva.mp4 | 1124 × 840 | 60 | 83 | 1.383 | OK |
| selo-direto-rupture-inverso.mp4 | 660 × 720 | 60 | 90 | 1.500 | OK |
| selo-direto-rupture.mp4 | 660 × 720 | 60 | 90 | 1.500 | OK |
| selo-rupture-inverso.mp4 | 660 × 720 | 60 | 72 | 1.200 | OK |
| selo-rupture.mp4 | 660 × 720 | 60 | 72 | 1.200 | OK |
| selo-sem-selo-inverso.mp4 | 660 × 720 | 60 | 72 | 1.200 | OK |
| selo-sem-selo.mp4 | 660 × 720 | 60 | 72 | 1.200 | OK |
| zoom-rosto-frente.mp4 | 1080 × 1080 | 60 | 876 | 14.600 | OK |
| zoom-rosto-reserva.mp4 | 1080 × 1080 | 60 | 867 | 14.450 | OK |
| zoom-rosto-rupture.mp4 | 1080 × 1080 | 60 | 560 | 9.333 | OK |
| zoom-rosto-sobrecarga.mp4 | 1080 × 1080 | 60 | 158 | 2.633 | OK |

## Imagens

32/32 WebP decodificadas. Três dimensões divergentes nos manifestos desktop/mobile foram ajustadas à resolução real: acessório de obsidiana (435 × 462), botas (481 × 524), cinto (532 × 462). Proporções inalteradas.

## Limitações

18/18 clipes de olhos/máscara/selo correspondem às contagens e FPS esperados. Todos os 32 mapas de corpo/rosto apontam para tempos dentro das durações dos destinos. Isso não garante continuidade de pose ou aparência dos quadros. A identidade com as mídias originalmente usadas para criar os mapas não foi demonstrada.

15/15 testes unitários passaram. A instalação npm falhou novamente com EAI_AGAIN e o build Vite não pôde ser executado (`vite: not found`). Não há dist/ nem aprovação para publicação. Testes de navegador, equivalência visual, desempenho e instalação real do SW permanecem pendentes.
