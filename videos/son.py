"""Voix Kokoro et bruit de crayon. Usage : son.py voix|mixage entree.json dossier"""

import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 24000
ICI = Path(__file__).parent
# Débit un peu plus vif que le naturel de Kokoro. Une phrase trop longue ralentit toujours le tracé, pas l'inverse.
DEBIT = 1.12


def lettres(texte):
    return re.sub(r"[^a-z]", "", texte.lower())


def departs(a, groupes, ecoute):
    """Instant où la voix commence chaque groupe de mots, retrouvé en écoutant la phrase produite."""
    marge = SR // 4
    flux = ecoute.create_stream()
    flux.accept_waveform(SR, np.concatenate([np.zeros(marge), a, np.zeros(marge)]).astype(np.float32))
    ecoute.decode_stream(flux)
    entendu, instants = "", []
    jetons, temps = flux.result.tokens, flux.result.timestamps
    for i, (jeton, t) in enumerate(zip(jetons, temps)):
        suivant = temps[i + 1] if i + 1 < len(temps) else t + 0.1
        mot = lettres(jeton)
        entendu += mot
        instants += [t - marge / SR + (suivant - t) * n / len(mot) for n in range(len(mot))]
    attendu = lettres("".join(groupes))
    blocs = SequenceMatcher(None, attendu, entendu, autojunk=False).get_matching_blocks()
    if sum(b.size for b in blocs) < 0.75 * len(attendu):
        raise SystemExit(f"Voix mal reconnue : « {' '.join(groupes)} » entendu « {entendu} »")
    # Lettres non reconnues : instant déduit de leurs voisines.
    connus = {b.a + n: instants[b.b + n] for b in blocs for n in range(b.size)}
    rangs = sorted(connus)
    debuts, rang = [], 0
    for g in groupes:
        debuts.append(max(0.0, float(np.interp(rang, rangs, [connus[x] for x in rangs]))))
        rang += len(lettres(g))
    return [0.0, *debuts[1:]]


def voix(demande, dossier):
    import sherpa_onnx
    from kokoro_onnx import Kokoro

    k = Kokoro(str(ICI / ".cache/kokoro-v1.0.onnx"), str(ICI / ".cache/voices-v1.0.bin"))
    modele = ICI / ".cache/alignement"
    ecoute = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
        model=str(modele / "model.int8.onnx"), tokens=str(modele / "tokens.txt")
    )
    # « a+b » mélange deux voix à parts égales.
    noms = demande["voix"].split("+")
    timbre = sum(k.get_voice_style(n) for n in noms) / len(noms)
    langue = "en-gb" if noms[0].startswith("b") else "en-us"
    durees, mots = [], []
    for i, groupes in enumerate(demande["textes"]):
        texte = " ".join(groupes)
        # Le point d'exclamation donne de l'élan à la voix ; le sous-titre garde le point, et « ... » reste une attente.
        a, sr = k.create(re.sub(r"(?<!\.)\.(?!\.)", "!", texte), voice=timbre, speed=DEBIT, lang=langue)
        assert sr == SR
        fort = np.flatnonzero(np.abs(a) > 0.01)
        a = a[max(0, fort[0] - SR // 50) : fort[-1] + SR // 12]
        sf.write(dossier / f"phrase-{i}.wav", a, SR)
        durees.append(len(a) / SR)
        mots.append(departs(a, groupes, ecoute))
    (dossier / "durees.json").write_text(json.dumps({"durees": durees, "departs": mots}))


def bruit_filtre(n, bas, haut, alea):
    """Bruit blanc limité à une bande de fréquences."""
    spectre = np.fft.rfft(alea.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spectre *= np.exp(-((np.log(np.maximum(f, 1) / np.sqrt(bas * haut)) / np.log(haut / bas)) ** 2) * 4)
    s = np.fft.irfft(spectre, n)
    return s / np.sqrt(np.mean(s**2))


def crayon(montage):
    """Frottement calculé, sans aucun enregistrement : il est donc libre de droits."""
    n = int(montage["duree"] * SR)
    alea = np.random.default_rng(4)
    souffle = bruit_filtre(n, 1200, 6000, alea)
    grain = 1 + 0.35 * np.clip(bruit_filtre(n, 8, 40, alea), -2, 2)
    volume = np.zeros(n)
    t = np.arange(n) / SR
    for g in montage["gestes"]:
        k = (t - g["debut"]) / (g["fin"] - g["debut"])
        dedans = (k > 0) & (k < 1)
        volume[dedans] = np.maximum(volume[dedans], np.sin(np.pi * k[dedans]) ** 0.5)
    s = 0.022 * souffle * grain * volume
    for instant in montage["points"]:
        d = t - instant
        s += np.where(d >= 0, 0.10 * souffle * np.exp(-np.maximum(d, 0) * 90), 0)
    return s


def mixage(montage, dossier):
    s = crayon(montage)
    sf.write(dossier / "sans-voix.wav", s, SR)
    parole = np.zeros_like(s)
    for i, debut in enumerate(montage["voix"]):
        a, _ = sf.read(dossier / f"phrase-{i}.wav")
        d = int(debut * SR)
        assert d + len(a) <= len(s), "Une phrase dépasse la fin de la vidéo"
        parole[d : d + len(a)] += a
    sf.write(dossier / "voix.wav", parole, SR)


if __name__ == "__main__":
    {"voix": voix, "mixage": mixage}[sys.argv[1]](json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3]))
