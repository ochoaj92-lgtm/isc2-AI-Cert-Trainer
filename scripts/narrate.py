"""Render the PDF-derived scripts to local MP3s with frame-accurate cue boundaries.

Run outside the website build. See README for model filenames and dependencies.
"""

from argparse import ArgumentParser
from concurrent.futures import ProcessPoolExecutor, as_completed
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]
TIMES = ROOT / "src/films/timing.json"
OUT = ROOT / "public/narration"
RATE = 24000


def spoken(text):
    # Pronunciation adjustments only. The original text remains the caption.
    pronunciations = {
        "OWASP": "oh wasp", "MITRE": "myter", "ATLAS": "Atlas",
        "NIST": "nist", "IAM": "I A M", "MFA": "M F A", "SIEM": "sim",
        "API": "A P I", "APIs": "A P eyes", "EU": "European Union", "GDPR": "G D P R",
        "ISO": "I S O", "42001": "forty two thousand and one", "Agent2Agent": "agent to agent",
        "STRIDE": "stride", "MAESTRO": "maestro", "MLOps": "M L ops", "RAG": "rag",
        "AI": "A I", "ML": "M L",
        "CNN": "C N N", "CNNs": "C N Ns", "RNN": "R N N", "RNNs": "R N Ns",
        "LLM": "L L M", "LLMs": "L L Ms", "CPU": "C P U", "CPUs": "C P Us",
        "GPU": "G P U", "GPUs": "G P Us", "TPU": "T P U", "TPUs": "T P Us",
        "NPU": "N P U", "NPUs": "N P Us", "AGI": "A G I", "ASI": "A S I",
        "VRAM": "V ram", "RAM": "ram", "RLHF": "R L H F", "LoRA": "lora",
        "PEFT": "peft", "MCP": "M C P", "A2A": "A two A", "ACL": "A C L",
        "ACLs": "A C Ls", "PSI": "P S I", "HITL": "H I T L", "HOTL": "H O T L",
        "PII": "P I I", "PHI": "P H I", "DLP": "D L P", "TEE": "T E E",
        "SOC": "sock", "SAST": "sast", "SCA": "S C A", "HR": "H R",
        "PDF": "P D F", "PDFs": "P D Fs", "SQL": "sequel", "XSS": "X S S",
        "FP16": "F P sixteen", "INT8": "int eight", "INT4": "int four",
        "SSNs": "S S Ns", "ROC": "R O C", "AUC": "A U C", "PR": "P R", "RMF": "R M F",
        "HIPAA": "hippa", "HTTP": "H T T P", "IP": "I P", "PyPI": "pie P I",
        "GPAI": "G P A I", "FLOPs": "flops", "EUR": "euros", "CAIO": "C A I O",
        "CISO": "sisso", "DPO": "D P O", "SLE": "S L E", "ARO": "A R O", "ALE": "A L E",
        "DPIA": "D P I A", "DPIAs": "D P I As", "FRIA": "F R I A", "FRIAs": "F R I As",
        "CVE": "C V E", "CVEs": "C V Es", "PCI": "P C I", "DSS": "D S S",
        "BIPA": "bippa", "FTC": "F T C", "SBOM": "S bom", "SBOMs": "S boms",
        "AIBOM": "A I bom", "AIBOMs": "A I boms", "BOM": "bom", "SLA": "S L A", "SLAs": "S L As",
        "TEEs": "T E Es", "DNS": "D N S", "OAuth": "oh auth", "SaaS": "sass",
        "NYC": "New York City", "IEC": "I E C", "US": "U S", "UK": "U K", "ROI": "R O I",
        "NER": "N E R", "SGD": "S G D", "DP": "D P", "STRIP": "strip", "TSTR": "T S T R",
        "DSPM": "D S P M", "CSPM": "C S P M", "TLS": "T L S", "mTLS": "mutual T L S",
        "DEK": "deck", "DEKs": "decks", "KEK": "keck", "KEKs": "kecks",
        "KMS": "K M S", "HSM": "H S M", "HSMs": "H S Ms", "BYOK": "B Y O K", "HYOK": "H Y O K",
        "FIPS": "fips", "SSD": "S S D", "SSDs": "S S Ds", "SR": "S R", "LAION": "lion",
        "ADR": "A D R", "ADRs": "A D Rs", "MIG": "mig", "VESDA": "vesda", "TPM": "T P M",
        "CI": "C I", "CD": "C D", "OIDC": "O I D C", "LLMOps": "L L M ops",
        "DataOps": "data ops", "SLSA": "salsa", "JSON": "jason", "HTML": "H T M L",
        "M2M": "M two M", "SSO": "S S O", "SCIM": "skim", "FIDO2": "fido two",
        "SPIFFE": "spiffy", "SPIRE": "spire", "DPoP": "D pop", "PoLP": "P O L P",
        "SoD": "S O D", "JIT": "jit", "RBAC": "R back", "ABAC": "A back",
        "ReBAC": "ree back", "PBAC": "P back", "IdP": "I D P", "ISPM": "I S P M",
        "ITDR": "I T D R", "CM": "C M", "SOAR": "soar", "WORM": "worm", "UEBA": "U E B A",
        "CVSS": "C V S S", "CISA": "sissa", "KEV": "kev", "EPSS": "E P S S",
        "MTTR": "M T T R", "NIS2": "nis two", "SEC": "S E C", "RCA": "R C A",
        "UTC": "U T C", "BC": "B C", "DR": "D R", "TTP": "T T P", "TTPs": "T T Ps",
        "ISAC": "eye sack", "ISACs": "eye sacks", "PASTA": "pasta", "CSA": "C S A",
        "AIDLC": "A I D L C", "CUEC": "C U E C", "CUECs": "C U E Cs",
        "PyRIT": "pirate", "ART": "art", "ASR": "A S R", "CWE": "C W E",
        "KRI": "K R I", "KRIs": "K R Is", "PRs": "P Rs", "ID": "I D", "IDs": "I Ds",
    }
    return re.sub(r"\b(?:[A-Z][A-Za-z0-9]*|mTLS)\b", lambda m: pronunciations.get(m[0], m[0]), text)


def render(model, ref, lines):
    cues = [0]
    parts = []
    frames = 0
    for i, text in enumerate(lines):
        samples, rate = model.create(spoken(text), voice="af_heart", speed=1.04, lang="en-us")
        rms = np.sqrt(np.mean(samples**2))
        if rate != RATE or not (4 < len(samples) / rate < 25 and rms > 0.001):
            raise ValueError(f"Unexpected audio for {ref} cue {i}: {len(samples)/rate}s, RMS {rms}")
        samples = np.clip(samples * min(0.1/rms, 0.97/np.max(np.abs(samples))), -1, 1)
        samples[:120] *= np.linspace(0, 1, 120)
        samples[-120:] *= np.linspace(1, 0, 120)
        pause = 0.75 if i % 3 == 2 else 0.38
        clip = np.pad(samples, (int(RATE*0.11), int(RATE*pause)))
        parts.append(clip)
        frames += len(clip)
        cues.append(round(frames / RATE, 3))
    subprocess.run([
        "ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE),
        "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "56k",
        "-metadata", f"title=AI Security Trainer - Quest {ref}", str(OUT / f"{ref}.mp3"),
    ], input=np.concatenate(parts).astype("<f4").tobytes(), check=True)
    return cues


_WORKER_MODEL = None


def load_model(models_dir, use_cuda, threads=2):
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = threads
    providers = ["CPUExecutionProvider"]
    if use_cuda:
        providers.insert(0, ("CUDAExecutionProvider", {"cudnn_conv_algo_search": "HEURISTIC",
                                                       "gpu_mem_limit": 3400000000}))
    session = ort.InferenceSession(str(models_dir / "kokoro-v1.0.onnx"), opts, providers=providers)
    return Kokoro.from_session(session, str(models_dir / "voices-v1.0.bin")), session.get_providers()


def init_worker(models_dir, use_cuda, threads):
    global _WORKER_MODEL
    _WORKER_MODEL, _ = load_model(models_dir, use_cuda, threads)


def run_job(job):
    ref, lines, digest = job
    return ref, digest, render(_WORKER_MODEL, ref, lines)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("models", type=Path)
    parser.add_argument("--cuda", action="store_true")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--only", nargs="+")
    parser.add_argument("--workers", type=int, default=1)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    known = json.loads(TIMES.read_text()) if TIMES.exists() else {}
    jobs = []
    for file in sorted((ROOT / "src/data/briefings").glob("d*.json")):
        for ref, section in json.loads(file.read_text()).items():
            if args.only and ref not in args.only:
                continue
            lines = [beat[2] for scene in section["scenes"] for beat in scene["beats"]]
            digest = sha256("\n".join(lines).encode()).hexdigest()
            if (not args.force and known.get(ref, {}).get("hash") == digest
                    and (OUT / f"{ref}.mp3").is_file()):
                continue
            jobs.append((ref, lines, digest))
    if not jobs:
        return
    if args.workers > 1:
        print(f"Rendering {len(jobs)} files with {args.workers} CPU workers", flush=True)
        with ProcessPoolExecutor(
            max_workers=args.workers,
            initializer=init_worker,
            initargs=(args.models, args.cuda, 3),
        ) as pool:
            futures = [pool.submit(run_job, job) for job in jobs]
            for fut in as_completed(futures):
                ref, digest, cues = fut.result()
                known[ref] = {"hash": digest, "cues": cues}
                TIMES.write_text(json.dumps(known, sort_keys=True, indent=2) + "\n")
                print(f"{ref}  {cues[-1]:.1f}s", flush=True)
    else:
        model, providers = load_model(args.models, args.cuda, 2)
        print("Rendering with", providers, flush=True)
        for ref, lines, digest in jobs:
            cues = render(model, ref, lines)
            known[ref] = {"hash": digest, "cues": cues}
            TIMES.write_text(json.dumps(known, sort_keys=True, indent=2) + "\n")
            print(f"{ref}  {cues[-1]:.1f}s", flush=True)


if __name__ == "__main__":
    main()
