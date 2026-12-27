"""Gerar diálogos com piper-tts 1.9.2 e FFmpeg. Argumentos: Tugão.onnx Helena.onnx."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave
from piper_tts import PiperVoice, SynthesisConfig

lines = json.loads(Path("src/ui/falas.json").read_text())
street = ["Sai da frente!", "Vamos lá! Estás a empatar o trânsito!",
          "Ai! Olha o meu carro!", "Ó pá! Vê por onde andas!"]
out = Path("public/falas")
out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for index, suffix in enumerate(["m3", "f3"]):
        voice = PiperVoice.load(sys.argv[index + 1])
        clips = {f"{i}-{suffix}": line for i, line in enumerate(lines)}
        clips.update({f"rua-{i}": line for i, line in enumerate(street) if i % 2 == index})
        if suffix == "m3":
            clips.update({"jogador-say": "Olá, tudo bem?", "jogador-ask": "Pode indicar-me o caminho?"})
        for name, line in clips.items():
            if "--jogador" in sys.argv and not name.startswith("jogador-"):
                continue
            road = name.startswith("rua")
            config = SynthesisConfig(length_scale=0.91 if road else 1.0)
            source = str(Path(tmp) / "fala.wav")
            with wave.open(source, "wb") as file:
                voice.synthesize_wav(line, file, syn_config=config)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", source,
                            "-af", "highpass=f=70,loudnorm=I=-17:TP=-2:LRA=8",
                            "-ar", "24000", "-b:a", "80k", str(out / (name+".mp3"))], check=True)
