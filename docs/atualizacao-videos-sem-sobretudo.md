# Atualização — vídeos explicativos sem sobretudo (1920×1440, 4:3)

Vídeos, capas (.png) e fallbacks (.webp) substituídos em `public/assets/video/`, mantendo os mesmos nomes de arquivo.
Pilar Dissipação (`pilares/dissipacao-v5`) agora vem do GIF de pixel art (recorte 4:3, ampliação 4× sem suavização, 50 fps).

## Barras de energia dos encerramentos (src/systems/ReserveBars.js)
As barras seguem o `currentTime` do vídeo; os instantes abaixo foram remedidos nos vídeos novos.

| Encerramento | Instantes (ms) |
|---|---|
| Voluntário (5,5 s) | dissipação 1900–2900 · excedente dissipado 2900–3450 · máscara se desfaz 3450–3800 |
| Recolocação de selos – reserva (6,4 s) | selos recolocados 1710 · vazio 4750 |
| Recolocação de selos – sobrecarga (6,4 s) | selos recolocados 1600 · vazio 4750 |
| Sobrecarga (7,5 s) | máscara se desfaz 2600–3050 · vazamento termina 6300 |
| Limite metabólico (3,0 s) | limite atingido 710 · colapso 1040–1220 |

Precisão estimada: ±50–100 ms. Novo rótulo na barra do voluntário: "Excedente dissipado".
Teste `site15-rupture-details` passou a usar `RESEAL_TIMES.empty` em vez de 4500 fixo.
