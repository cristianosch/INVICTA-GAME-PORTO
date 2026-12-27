# Publicar o INVICTA no GitHub e na Vercel

Guia de 27 de dezembro de 2026 para a raiz do projeto Vite. Ramo observado no repositório local — master.

## 1. Antes de abrir o repositório

- Confirma a licença MIT para o código original e revê [as condições dos recursos](LICENSES.md). Verifica a proveniência de novos ficheiros, incluindo capturas.
- Revê os autores com `git log --all --format='%an <%ae>' | sort -u`. Há um endereço Gmail no histórico local. Configurar o email privado do GitHub para novos commits mantém os anteriores intactos.
- Revê todos os ramos, tags, issues, pull requests, registos de Actions e ficheiros antigos no GitHub. Se encontrares uma chave, revoga-a antes de limpar o histórico. O .gitignore não remove ficheiros já versionados.
- Mantém fora do Git os dados brutos, .env, modelos de voz e credenciais. O .env.example contém apenas o caminho público do mapa. Tudo o que usar o prefixo VITE_ pode ficar visível no navegador.
- O campo private no package.json evita publicar o pacote por acidente no npm. A visibilidade do GitHub é configurada separadamente.

## 2. Testar e enviar

Na raiz do projeto, com Node.js 22.17 ou posterior da série 22 e npm:

```sh
git status -sb
git remote -v
npm ci
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npx playwright test tests/e2e/install.spec.ts --workers=1
npm run build
npm run preview
```

Abre o endereço indicado, testa Jogar e termina o servidor com Ctrl+C. Confirma que origin aponta para cristianosch/INVICTA-GAME-PORTO e que estás em master. Inclui os recursos compilados de public e os ficheiros novos do jogo. Revê o conteúdo preparado antes de confirmar.

```sh
git add .github/workflows/ci.yml .github/ISSUE_TEMPLATE .github/pull_request_template.md .gitignore .vercelignore LICENSE README.md CONTRIBUTING.md SECURITY.md docs index.html package.json package-lock.json vercel.json vite.config.ts scripts src tests public
git diff --cached --check
git diff --cached --stat
git diff --cached
```

Depois da revisão:

```sh
git commit -m "Prepara o INVICTA para contribuições públicas e deploy na Vercel"
git push origin master
```

Confirma no separador Actions que o fluxo Verificação passa. Se o ramo estiver protegido, envia um ramo separado e abre um pull request. Evita forçar o envio.

## 3. Abrir o GitHub

Em Settings → General → Danger Zone → Change repository visibility, seleciona Public e confirma apenas após a revisão. Ativa Issues, o reporte privado de vulnerabilidades e os alertas de dependências se disponíveis. Nas regras de master, considera exigir pull requests e o teste jogo antes da integração. Não exijas aprovações de terceiros enquanto fores o único mantenedor. Revê os fluxos de trabalho de forks antes de autorizar a execução.

## 4. Importar na Vercel

1. Abre [New Project](https://vercel.com/new), liga a conta GitHub e concede acesso ao repositório INVICTA-GAME-PORTO. Escolhe Import.
2. Mantém a raiz do repositório. Confirma Vite, Node.js 22.x, instalação `npm ci`, compilação `npm run build` e saída `dist`. O vercel.json define os comandos. O npm executa postbuild automaticamente para verificar os recursos.
3. Deixa as variáveis de ambiente vazias. O mapa incluído usa /maps/porto. O jogo não precisa de Python, base de dados ou chaves de APIs para este deploy. Não configures redirecionamentos gerais para index.html, pois os recursos precisam de respostas reais.
4. Seleciona Deploy. Em Settings → Environments → Production, confirma que o ramo de produção é master. Usa previews de pull requests para testar antes de integrar. Não exponhas segredos a código de forks.
5. Abre o domínio HTTPS. Confirma que /manifest.webmanifest e /maps/porto/manifest.json devolvem JSON, /sw.js devolve JavaScript e /third-party-licenses.md apresenta os avisos. Testa uma partida, o GPS, os controlos táteis e Instalar INVICTA. O jogo requer rede. Para testar no telemóvel usa o domínio de produção, sem proteção de acesso.
6. Adiciona o domínio validado à secção About do GitHub. Acompanha o consumo de transferência dos recursos no painel da Vercel. Em caso de regressão, usa Deployments para repor uma versão funcional e corrige o ramo de produção.

## Referências

[Visibilidade no GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility) · [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Integração Git](https://vercel.com/docs/deployments/git) · [Configuração](https://vercel.com/docs/project-configuration/vercel-json)
