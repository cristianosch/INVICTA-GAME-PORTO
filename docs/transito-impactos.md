# Trânsito e combate · 26 de dezembro de 2026

A captura do jogador e o eixo da Ponte Luís I no mapa local de origem OpenStreetMap orientam a abertura das guardas da marginal. Para observar a entrada pelo Porto usar `?inicio=acesso`.

Os parâmetros de jogo são estimativas. O impulso é aproximado pela variação horizontal da velocidade no passo de física. A partir de 3 m/s de variação, a mota do trânsito tomba e o condutor cai. Recuperam em cinco segundos. Os veículos do trânsito continuam em trajetos cinemáticos. A queda é animada, sem simulação independente de cada articulação. Para o jogador, a saída da mota requer um espaço livre ao lado.

As quatro interjeições originais em public/falas/rua-*.mp3 foram sintetizadas localmente com eSpeak pt-pt+m3 e convertidas com FFmpeg. Um bloqueio de cerca de 2,2 segundos pode provocar uma reclamação. Há uma pausa mínima de 3,8 segundos entre frases, com legenda e volume global. Os impactos usam síntese Web Audio.
