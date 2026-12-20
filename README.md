# INVICTA — Porto Open World
Protótipo WebGL 2 para teclado e rato. Arranca em Gaia, na Avenida de Diogo Leite.

![Menu](docs/menu.png)

## Jogar
Com Node 22.17 e npm 11, executar `npm ci` numa cópia nova, depois `npm run dev`. Abrir o endereço local do Vite e clicar em Jogar. O mapa compilado está em public/maps/porto. Não é necessário Python para jogar.

Usar WASD ou setas, Espaço para travar, R para regressar à partida, C para alternar vista, arrastar para rodar, roda para zoom, M para ampliar o mapa, F3 para diagnóstico e Esc para pausa.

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
