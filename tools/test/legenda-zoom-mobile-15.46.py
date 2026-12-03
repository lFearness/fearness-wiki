"""Teste geométrico isolado com CSS real, sem depender do React completo.
Executar com Python + Playwright e Chromium (ou CHROMIUM_PATH definido).
O motor de rolagem não integra o ZIP incremental: o teste injeta escalas.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
CSS=(ROOT/'src/styles/mobile.css').read_text()+'\n'+(ROOT/'src/styles/experience.css').read_text()
# Mesmo conteúdo e estrutura do ModularStage, mais a alternativa de contingência.
def markup(mode, kind):
    modular=kind in ('principal','rupture')
    primary=kind in ('principal','legacy-principal')
    rootclass='view-body' if primary else 'rupture-body' if kind!='outra-vista' else 'view-body'
    ident=' id="bigf"' if primary else ''
    frame='fr modular-frame' if modular else 'fr'
    stage='Normal' if primary else 'Rupture Sobrecarga'
    return f'''<!doctype html><html data-layout="{mode}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{CSS}\n/* Desativa somente a entrada da seção no fixture, não o zoom. */ section.on>*{{animation:none}}</style></head><body><main><section class="on"><div class="{rootclass}"><div class="hl"><figure{ident} class="z"><div class="{frame}" style="aspect-ratio:9/16"></div><figcaption><span class="stage-caption-name">{stage}</span><small class="face-zoom-hint" style="display:block;font:400 .68rem/1.35 sans-serif;letter-spacing:normal;margin-top:3px;color:inherit">Toque no rosto para ampliar.</small></figcaption></figure><p id="next" style="margin:0">Texto seguinte, sem margem superior.</p></div></div></section></main></body></html>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'],headless=True)
    page=b.new_page(viewport={'width':393,'height':873},has_touch=True,is_mobile=True)
    min_gap=1e9; count=0
    for width in (280,320,360,393,430,540,768,900):
        page.set_viewport_size({'width':width,'height':873})
        for kind in ('principal','rupture','legacy-principal','legacy-rupture'):
            page.set_content(markup('mobile',kind))
            # Força a escala imediatamente apenas para medir cada ponto da transição.
            page.locator('figure').evaluate("e=>e.style.transition='none'")
            for scale in (1,1.02,1.04,1.06,1.08,1.10,1.12,1.14,1.16):
                page.locator('figure').evaluate('(e,s)=>e.style.transform=`scale(${s})`',scale)
                g=page.evaluate('''()=>{let f=document.querySelector('figure'), c=f.querySelector('figcaption'), n=document.querySelector('#next');return {gap:n.getBoundingClientRect().top-c.getBoundingClientRect().bottom,margin:parseFloat(getComputedStyle(f).marginBlockEnd),scale:new DOMMatrixReadOnly(getComputedStyle(f).transform).a}}''')
                assert g['gap']>=0.5,(width,kind,scale,g)
                assert abs(g['scale']-scale)<.001,(width,kind,scale,g)
                assert g['margin']>0,(width,kind,scale,g)
                min_gap=min(min_gap,g['gap']);count+=1
    # Reproduz a sobreposição antiga no mesmo fixture, sem a reserva nova.
    page.set_viewport_size({'width':393,'height':873})
    page.set_content(markup('mobile','principal'))
    page.locator('figure').evaluate("e=>{e.style.transition='none';e.style.transform='scale(1.08)';e.style.marginBlockEnd='0'}")
    gapjs="""()=>document.querySelector('#next').getBoundingClientRect().top-document.querySelector('figcaption').getBoundingClientRect().bottom"""
    old_gap=page.evaluate(gapjs)
    assert old_gap<0,old_gap
    page.locator('figure').evaluate("e=>e.style.removeProperty('margin-block-end')")
    new_gap=page.evaluate(gapjs)
    assert new_gap>0,new_gap
    print(f'Reprodução a 393px e 108%: {old_gap:.2f}px antes; {new_gap:.2f}px depois.')
    # Controles negativos: demais figuras e desktop não recebem reserva.
    for mode,kind in [('mobile','outra-vista'),('desktop','principal'),('desktop','rupture')]:
        page.set_viewport_size({'width':393,'height':873})
        page.set_content(markup(mode,kind))
        assert page.locator('figure').evaluate('e=>parseFloat(getComputedStyle(e).marginBlockEnd)')==0,(mode,kind)
    page.set_content(markup('mobile','principal'))
    page.evaluate("document.documentElement.dataset.motion='off'")
    assert page.locator('figure').evaluate('e=>parseFloat(getComputedStyle(e).marginBlockEnd)')==0
    page.evaluate("delete document.documentElement.dataset.motion")
    page.emulate_media(reduced_motion='reduce')
    assert page.locator('figure').evaluate('e=>parseFloat(getComputedStyle(e).marginBlockEnd)')==0
    b.close()
    print(f'{count} combinações geométricas aprovadas (8 larguras × 4 variantes × 9 escalas). Menor folga: {min_gap:.2f}px.')
    print('5 controles negativos aprovados: outras vistas, desktop e movimento reduzido/desativado.')
