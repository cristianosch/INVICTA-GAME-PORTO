# INVICTA — Porto Open World

Explora o Porto e Vila Nova de Gaia num jogo de mundo aberto para o navegador. Percorre as ruas a pé, conduz veículos ou navega pelo Douro. O projeto usa TypeScript, Three.js e WebGL 2, com controlos de teclado, rato e toque.

[Contribuir](CONTRIBUTING.md) · [Instalar como PWA](docs/fase5-5-mobile.md) · [Publicar na Vercel](docs/DEPLOY.md) · [Segurança](SECURITY.md)

## Participar

O INVICTA está em desenvolvimento. São bem-vindos testes em dispositivos reais, melhorias de desempenho, correções de colisões e novas representações de locais do Porto. Consulta as [issues](https://github.com/cristianosch/INVICTA-GAME-PORTO/issues) ou propõe uma melhoria.

O código original segue a [licença MIT](LICENSE). Os mapas, fotografias, áudio e outros recursos têm [créditos e condições próprias](docs/LICENSES.md). A rádio em direto contacta serviços externos quando ativa.

![Menu](docs/menu.png)

## Jogar
Com Node 22.17 e npm 11, executar `npm ci` numa cópia nova, depois `npm run dev`. Abrir o endereço local do Vite e clicar em Jogar. O mapa compilado está em public/maps/porto. Não é necessário Python para jogar.

Usar WASD ou setas para andar ou conduzir, Shift para correr, Espaço para saltar ou travar, F junto à porta para entrar ou com o carro parado para sair, R para repor a personagem e os veículos, C para alternar vista, arrastar para rodar, roda para zoom, M para ampliar o mapa, F3 para diagnóstico e Esc para pausa.

## Reconstrução no Ubuntu
```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/download_osm.py
npm run world:build
```
A descarga é opcional quando data/raw já contém os quatro quadrantes e river.json. O processamento lê CHUNK_SIZE em metros e BOUNDS em oeste,sul,este,norte dentro do extrato. Os limites de reposição do carro estão ajustados à área original. Limpar a cache IndexedDB se alterar parâmetros com os mesmos originais.

## Verificação
```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

[Dados](docs/DATA_SOURCES.md) · [Licenças](docs/LICENSES.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Desempenho](docs/PERFORMANCE.md) · [Jogo](docs/GAME_DESIGN.md) · [Plano](docs/ROADMAP.md)

## Fase 3
O jogo inclui relevo processado, vegetação e referências no mapa ampliado com M. Na primeira reconstrução, o script obtém também a quadrícula Copernicus se faltar data/raw/porto-dem.tif. Os ficheiros compilados permitem jogar sem contactar fornecedores geográficos. Consultar [dados e aproximações](docs/DATA_SOURCES.md).

![Mapa do Porto](docs/map.png)

## Fase 3.1
Na marginal de Gaia, observar a calçada, o lancil, os candeeiros e as ondulações do Douro. Algumas fachadas têm padrões de azulejo azul e branco. Em Definições, a qualidade gráfica também regula o alcance da vegetação e dos detalhes das fachadas. F3 apresenta FPS, setores, chamadas de desenho, triângulos em milhares e coordenadas locais.

## Fase 4
Seguir a marginal a partir dos dois carros estacionados para encontrar a passadeira com semáforos. Os carros automáticos não são selecionáveis. N alterna entre as 10h e as 22h. V ativa ou silencia o som. A opção Definições permite ajustar o volume. Um dia dura 12 minutos de simulação, podendo demorar mais em dispositivos lentos. Esc suspende a circulação e silencia o áudio.

![Condução noturna em Gaia](docs/headlights.png)

## Fase 4.1 — Gaia e Porto
Escolher «Começar nos Clérigos» no menu ou abrir /?inicio=clerigos. O botão Jogar continua necessário. A escolha reinicia a sessão. R repõe o jogador e os dois carros na partida selecionada.

- E abre uma conversa até 5 m a pé ou 8 m num carro parado. Selecionar Cumprimentar ou Pedir indicações. Esc fecha o diálogo.
- Os destinos Clérigos, Sé e São Bento ficam assinalados a verde no mapa. A distância é em linha reta. X remove o destino.
- H buzina no carro. As pessoas próximas acenam, mesmo com o som desligado.

![Clérigos à noite](docs/clerigos.png)
![Conversa ao volante](docs/conversa.png)

## Versão 04.3
Escolher Gaia, Clérigos ou São Bento no menu. Na partida, a mota vermelha e o tuk-tuk amarelo ficam à direita, entre os dois coupés. F junto de cada veículo para conduzir. A mota vira mais depressa e o tuk-tuk tem menos velocidade.

Premir M, clicar numa rua e premir M de novo. O trajeto turquesa segue as ruas no minimapa e no mundo 3D. A indicação mostra a distância restante pela rede e X limpa o destino. Pedir indicações com E também ativa o GPS. O traçado destina-se exclusivamente ao jogo e ignora sentidos e proibições da circulação real.

![GPS entre Gaia e Porto](docs/gps.png)

A reconstrução com npm run world:build requer também data/raw/cmp-trees.geojson. Se faltar, o script descarrega o inventário municipal. Jogar com o mapa compilado não exige acesso às APIs.

## Ruas estreitas
Se o veículo ficar preso, prima **U** ao volante. O jogo procura espaço para manobrar numa rua até 90 m de distância, mantém o veículo e o destino GPS e deixa os restantes veículos onde estavam. Se não existir espaço livre, **R** repõe os quatro veículos e a personagem no início da zona escolhida, sem recarregar a página.

Com o veículo parado, **F** também procura uma saída à frente e atrás quando as portas ficam encostadas às paredes.
