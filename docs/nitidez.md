# Investigação da nitidez dos vídeos de corpo (desktop)

Medido no site legado, Chromium 157 (headless, renderização por software), 1920×1080, DPR 1.

## Fatos medidos
- O palco ocupa ~573×1018 px; o vídeo de corpo é 1440×2560. Redução de ~2,5×.
- O site legado sobrepõe ao `<video>` um `<canvas class="stage-hq">` (drawImage, `imageSmoothingQuality='high'`). Os dois caminhos coexistem.
- Em um quadro congelado (corpo-frente, t = 2,0 s), recorte sem a bolinha do rosto, métrica de nitidez (variância do laplaciano):
  - Referência (ffmpeg → Lanczos3 até o tamanho do palco): **1703**
  - Canvas atual: **1119** (≈ 34% mais suave que a referência)
  - Vídeo nativo sem canvas: **2071** (≈ 22% mais contrastado que a referência; típico de aliasing de redução)
- PSNR alinhado contra a referência: canvas 21,9 dB · nativo 22,2 dB (próximos; a métrica de nitidez é a que distingue).

## O que NÃO foi provado
- Em que momentos o usuário vê cada caminho. O canvas fica `painted` o tempo todo nas medições; a "nitidez que volta nas interações" não foi reproduzida.
- Comportamento com GPU real, DPR 1,25/1,5/2 ou monitores 4K: este ambiente não os tem.

## Hipóteses para a próxima etapa
1. Os dois caminhos usam filtros diferentes; qualquer alternância entre eles é percebida como mudança de nitidez.
2. Escolher um único caminho de redução e usá-lo sempre (candidato: WebGL com amostragem mipmapped/Lanczos, ou canvas sempre ativo com tamanho físico exato) elimina a variação.
Decidir depois de medir em hardware real (DPR do usuário).

Reprodução: `tools/test/measure-sharpness.cjs` (precisa do site legado servido em http://localhost:8123 e de `/tmp/ref_full.png`, um quadro extraído com ffmpeg).
