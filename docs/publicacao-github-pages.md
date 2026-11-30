# Publicação automática — Fearness 0.7

Endereço: https://lfearness.github.io/fearness-wiki/.
O projeto continua com base relativa (`./`) no Vite e com a navegação por hash. Não é necessário mudar a URL, criar outro repositório ou publicar os arquivos fonte como HTML bruto.

## Primeira publicação (GitHub Desktop + VS Code)

1. Faça backup da versão antiga (por exemplo, crie uma branch `backup-html` a partir da versão publicada e envie-a ao GitHub). Não apague o repositório nem a pasta oculta `.git`.
2. Clone o repositório `lfearness/fearness-wiki` no GitHub Desktop, caso ainda não esteja clonado. Selecione a branch padrão do repositório (geralmente `main` ou `master`).
3. Extraia os três ZIPs atuais **na mesma pasta temporária**. A raiz deve conter `package.json`, `index.html`, `src`, `public`, `tools`, `docs`, `.github` e `.gitignore`. Habilite a exibição de arquivos ocultos se necessário.
4. Na pasta clonada, remova apenas os arquivos da antiga publicação que serão substituídos (`index.html`, `mobile.html`, `sw.js`, `assets/` na raiz, por exemplo). Preserve `.git` e eventuais arquivos próprios do repositório, como `LICENSE` ou `CNAME` se existirem. Copie o conteúdo extraído, incluindo `.github/workflows/deploy.yml`. Revise outros workflows de publicação existentes para não haver dois fluxos concorrentes. Não copie a pasta temporária inteira como subpasta.
5. Abra a pasta clonada no VS Code. Com Node 22.12 ou superior da série 22:

   ```sh
   npm install
   npm run verify:assets
   npm test
   npm run build
   npm run verify:dist
   npm run preview
   ```

   Abra o endereço indicado pelo Vite. Confira as três abas e as transições no desktop, e o layout móvel. `Ctrl+C` encerra o servidor. Para testes E2E adicionais, `npx playwright install chromium` e `npm run test:e2e`.
6. No GitHub, abra o repositório → Settings → Pages → Build and deployment → Source → **GitHub Actions**. Não crie outro workflow sugerido pela interface: este pacote já inclui o arquivo necessário. Se houver proteção do ambiente `github-pages`, permita a branch padrão conforme as configurações do repositório.
7. No GitHub Desktop, revise as mudanças, incluindo o `package-lock.json` gerado por `npm install` e o workflow. Faça Commit na branch padrão e Push origin. Não envie `node_modules`, `dist` ou ZIPs.
8. Abra a aba Actions e confira o workflow **Fearness — GitHub Pages**. Caso o envio tenha ocorrido antes de configurar Pages, execute-o manualmente em Actions → Run workflow, na branch padrão. O site só será implantado após as verificações bem-sucedidas. O endereço aparece no job `deploy`.

## Próximas atualizações

Copie os arquivos atualizados sobre a pasta clonada, preserve `.git` e o lockfile quando as dependências não mudarem. Teste localmente e faça commit/push. O workflow só publica a branch padrão; outras branches não implantam o site. A execução manual também deve ser feita na branch padrão.

## Fluxo e segurança

Instalação → referências de mídia → testes de lógica → build Vite → validação da pasta dist (hash das mídias e manifesto de cache) → envio do artefato → deploy. As ações oficiais estão fixadas nos commits do exemplo atual do Vite. O token fornecido pelo GitHub Actions usa permissões de escrita apenas no job de publicação. Não é necessário criar um token pessoal. Sem lockfile, a instalação inicial usa `npm install` e registra aviso; com lockfile usa `npm ci`, que falha se as dependências estiverem inconsistentes. Versione o lockfile para garantir reprodutibilidade.

Apenas o conteúdo de `dist` é publicado. As fontes React e documentação continuam no repositório. Os arquivos de mídia são mantidos e o build gera a revisão de cache automaticamente. Em caso de falha antes do deploy, o site já publicado não é substituído pelo build incompleto. Para voltar à versão anterior, reverta o commit e envie a reversão. A restauração da versão HTML antiga pode exigir voltar temporariamente ao modo de publicação por branch.

## Limitações da preparação

O registro npm não estava acessível no ambiente de preparação. Não foi possível gerar um lockfile autêntico, instalar Vite ou executar um build real aqui; o primeiro build e a implantação devem ser confirmados no computador/GitHub. Os testes de lógica e a verificação das referências de mídias foram executados. Nenhum arquivo do repositório remoto foi modificado nesta preparação.

Referências: https://vite.dev/guide/static-deploy e https://docs.github.com/pt/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages.
