# Vozes e cidade · 26 de dezembro de 2026

O jogo reproduz 22 frases de conversa e quatro de trânsito pré-geradas a partir de texto original com Piper 1.9.2 e FFmpeg. Estas faixas substituem as versões eSpeak das mesmas falas. Não é necessário enviar diálogos à rede nem instalar os modelos nos dispositivos dos jogadores.

- [Tugão medium](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_PT/tug%C3%A3o/medium), português europeu, repositório rhasspy/piper-voices. A ficha indica CC0 para os dados de treino.
- [Helena medium](https://huggingface.co/brunodbarros/piper-tts-pt_BR-helena-medium), português brasileiro, brunodbarros, modelo publicado sob MIT.

Para regenerar localmente, instalar FFmpeg e piper-tts==1.9.2 na .venv e guardar os dois modelos fora do repositório com o respetivo .onnx.json ao lado. A partir da raiz executar `.venv/bin/python scripts/vozes_piper.py caminho/tugao.onnx caminho/helena.onnx`. O texto dos diálogos está em src/ui/falas.json e as interjeições estão no script.

A distribuição dos veículos, os uniformes e os percursos são representações fictícias. Cada rota de ambulância alterna entre serviço normal e um período de emergência de 16 segundos a cada 65, com fases diferentes entre rotas. A distância audível estimada é 95 m. Os agentes patrulham a pé e os cães acompanham os donos. Nesta fase não há missões de salvamento nem perseguições policiais.

## Protagonista e sirenes · 26 de dezembro de 2026

As duas escolhas de diálogo do protagonista usam Tugão (pt-PT) em jogador-say.mp3 e jogador-ask.mp3. A indicação «Tu» identifica a fala antes da resposta do peão. O argumento opcional `--jogador` regenera apenas estas gravações.

Depois de assumir o volante de uma ambulância ou de um carro da GNR com F, usar L para ligar ou desligar a sirene e os pirilampos em conjunto. O sinal começa desligado e desliga-se ao sair. H continua a buzinar e V controla o som global.
