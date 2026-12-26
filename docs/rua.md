# Fase 5 · Interações na rua

25 de dezembro de 2026

- A pé, aproxima-te do veículo e prime **F** quando surgir a indicação. O veículo em circulação para, o condutor afasta-se e podes conduzir. Para sair, trava e prime **F**. A posição é mantida até repores a partida com **R** ou saíres do jogo. A pintura na oficina continua reservada aos dois coupés originais.
- A pé, vira-te para uma pessoa próxima e usa o **botão esquerdo ou direito**. O soco dura meio segundo e tem alcance estimado de 1,80 m. Os peões próximos usam cápsulas físicas junto ao jogador. Ao volante aplica-se o sistema de impactos.
- Usa **E** junto de uma pessoa, a pé ou com o veículo parado. Escolhe uma resposta escrita. **V** alterna o som fora do diálogo. As legendas permanecem disponíveis.

As 11 falas originais em src/ui/falas.json foram sintetizadas localmente com eSpeak em português europeu, variantes f3 e m3, a 156 palavras por minuto. Cada ficheiro em public/falas usa o índice da frase a partir de zero e a variante. O FFmpeg converteu os ficheiros para MP3 a 56 kbit/s.

As capturas de referência enviadas pelo utilizador, Google Street View de junho de 2025, mostram os números 242 e 344 da Avenida de Diogo Leite. A disposição das bancas, vasos, faixa verde e esplanadas é uma interpretação visual. Os intervalos de 14 m e as dimensões do mobiliário são estimativas. O traçado segue a rede OpenStreetMap local descrita em DATA_SOURCES.md. Não foram incorporados píxeis das capturas. As mesas, cadeiras, vasos e bancas têm volumes de colisão estimados a partir da geometria visível. As árvores, os candeeiros e os semáforos usam cilindros ao longo dos troncos ou postes.

## Reação das esplanadas aos embates

25 de dezembro de 2026. Para o veículo conduzido pelo jogador, a trajetória do próximo passo de física é verificada antes de resolver as colisões. Mesas, cadeiras e vasos tombam em movimento e partem-se a partir de 10 m/s. O veículo conserva 91% da velocidade horizontal em cada passo com impacto. Estes valores são escolhas de jogabilidade. O apoio central cai com a mesa e o toldo desaparece ao perder os dois apoios. Os fragmentos são visuais. Bancas, árvores, postes e edifícios continuam fixos. A reposição da partida com **R** restaura o mobiliário.

A pé, aproxima-te de uma cadeira com mesa intacta na Avenida de Diogo Leite. Prime **T** para te sentares e novamente **T** para te levantares. O jogo procura um espaço livre perto da cadeira se a posição anterior estiver ocupada. **E** continua a permitir conversar.
