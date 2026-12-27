# Fase 5.5 — Telemóvel

27 de dezembro de 2026. Fonte dos parâmetros e dos resultados de teste — código do INVICTA e testes locais em Chromium com toque emulado.

## Jogar

Usa um navegador com WebGL 2 e roda o telemóvel na horizontal. Move o joystick à esquerda, arrasta sobre a cena para rodar a câmara e aproxima ou afasta dois dedos para ajustar a distância. Toca no minimapa para escolher um destino. As ações disponíveis mudam consoante o local e o veículo.

O modo tátil é automático para apontadores de baixa precisão. Para testar, acrescenta `?mobile=1` ao endereço ou `?mobile=0` para usar os controlos de computador.

Na condução, arrasta o joystick para cima para acelerar e para baixo para travar. Mantém para baixo depois de parar para fazer marcha-atrás. As diagonais combinam a direção com o avanço ou recuo. Ao soltar, o veículo conserva alguma inércia. Os pedais têm prioridade sobre o movimento vertical do joystick. Nas embarcações, liga primeiro o motor.

## Teste local

Numa rede privada de confiança, executa `npm run build` e depois `npm run preview -- --host 0.0.0.0`. Abre no telemóvel, na mesma rede Wi-Fi, o endereço Network indicado pelo Vite. Para instalar a aplicação web num dispositivo compatível, serve a pasta dist por HTTPS. É necessária ligação para carregar a cidade. O serviço de produção apresenta um aviso ao tentar abrir o jogo sem rede depois da primeira ativação.

## Desempenho e validação

Os setores próximos têm prioridade. A escala de renderização varia entre 70% e 100% da base móvel. Os limiares de 24 e 43 FPS são estimativas iniciais para reduzir ou subir a resolução. A fluidez e o consumo de memória em Android e iOS ainda precisam de medição em aparelhos físicos.

Os testes em tests/e2e/mobile.spec.ts cobrem mapa, condução, rádio, pausa, casa e garagem. O manifesto e o aviso sem rede foram verificados separadamente no Chromium com a versão de produção.

## Instalação em computador, tablet e telemóvel

Em 27 de dezembro de 2026 foi adicionado o botão Instalar INVICTA ao menu. Usa o pedido nativo quando disponível e apresenta instruções alternativas. A instalação depende do navegador e do sistema. O ícone adaptável deriva do desenho original do projeto. Referência consultada — [MDN, Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable). Os testes em install.spec.ts simulam o pedido e o estado instalado. Para distribuição, publicar o conteúdo de dist na raiz de uma origem HTTPS.
