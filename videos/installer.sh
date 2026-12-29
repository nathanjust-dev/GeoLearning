#!/usr/bin/env bash
# Installe la voix Kokoro (gratuite, licence Apache 2.0) dans videos/.cache. À lancer une seule fois.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .cache
[ -x .cache/venv/bin/python ] || python3 -m venv .cache/venv
.cache/venv/bin/pip install --quiet kokoro-onnx==0.7.0 soundfile sherpa-onnx
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -f ".cache/$f" ] || { curl -fL --retry 3 -o ".cache/$f.part" "$base/$f" && mv ".cache/$f.part" ".cache/$f"; }
done
# Reconnaissance vocale : elle sert seulement à savoir quand chaque mot est dit.
if [ ! -f .cache/alignement/model.int8.onnx ]; then
  mkdir -p .cache/alignement
  curl -fL --retry 3 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-ctc-en-conformer-small.tar.bz2 |
    tar xj -C .cache/alignement --strip-components=1 --wildcards '*/model.int8.onnx' '*/tokens.txt'
fi
echo "Voix prête."
