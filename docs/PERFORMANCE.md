# Medições locais
Chromium headless via Playwright, SwiftShader ativado, 1280 × 720, qualidade média, partida em Gaia. Amostra F3 final de 6 FPS, 9 setores, 66 chamadas. Execuções intermédias de 4 a 7 FPS. Não é uma média de percurso nem valida o objetivo de 60 FPS em GPU. Com FPS baixos, o limite de acumulação abranda o tempo de simulação. A build avisa sobre o módulo principal de aproximadamente 4,92 MB (1,82 MB gzip), incluindo Rapier. Medir GPU física e tempo de geração dos setores antes de aumentar detalhe.

![Condução](porto.png)

## Fase 3
Chromium headless com SwiftShader ativado em 1280 × 720, última amostra F3 de 4 FPS, 9 setores e 108 chamadas. Teste de integração em 28,9 s. Módulo principal de 4,94 MB, 1,82 MB gzip. O desempenho em GPU física continua por medir.

## Fase 3.1
No mesmo teste de condução em Chromium com SwiftShader, qualidade média e janela 1280 × 720, a amostra inicial indicou 4 FPS e 108 chamadas. A última amostra indicou 7 FPS, 45 chamadas e cerca de 217 mil triângulos. Ambas tinham 9 setores. As amostras são instantâneas em posições próximas e não representam médias nem garantias em GPU física. O percurso inclui paragem por colisão com o carro azul quando se mantém W premido.

O teste passou duas vezes consecutivas em 17,8 e 17,5 segundos após verificar a indicação de entrada a cada frame. A execução inicial demorou 29,2 segundos. O tempo inclui capturas e esperas do navegador.

## Fase 4
Na amostra diurna do teste final em Chromium com SwiftShader e qualidade média, o painel indicou 6 FPS, 47 chamadas, 9 setores e cerca de 221 mil triângulos. O teste durou 23 s e passou também pelo modo noturno. Não foi medida uma GPU dedicada.

## Fase 4.1
Dois testes consecutivos no Chromium com SwiftShader. Clérigos em 21,3 s e Gaia em 29,5 s. A amostra de Gaia registou 5 FPS, 53 chamadas, 9 setores e cerca de 287 mil triângulos. A carga gráfica subiu face à fase 4. O resultado não mede o desempenho numa GPU dedicada.
