"""Generate new catalog clips against the pinned TalktoFit source and body rigs."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import importlib.util
import json
from multiprocessing import get_context
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
REVISION = "61230a8e997d0199d31db7978fc77ba22f13c1dd"
HERE = Path(__file__).resolve().parent
SOURCES = {}
BUILD = None


def load(upstream):
    global SOURCES, BUILD
    if BUILD is not None:
        return
    actual = subprocess.check_output(
        ["git", "-C", str(upstream), "rev-parse", "HEAD"], text=True
    ).strip()
    if actual != REVISION:
        raise ValueError(f"Expected TalktoFit revision {REVISION}, got {actual}")
    os.environ["OPENBLAS_NUM_THREADS"] = "1"
    os.environ["GOOD"] = "1"
    sys.path.insert(0, str(upstream / "motions"))
    import build
    spec = importlib.util.spec_from_file_location("catalog_variants", HERE / "catalog-variants.py")
    variations = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(variations)
    SOURCES, BUILD = variations.CLIPS, build


def generate(task):
    id, sex, destination = task
    entry = SOURCES[id]
    name = entry["id"]
    with tempfile.TemporaryDirectory() as work:
        BUILD.DATA = Path(work)
        for folder in ("clips", "equipment"):
            (BUILD.DATA / folder).mkdir()
        for prop in [entry["prop"]] if entry["prop"] else []:
            BUILD.lib.HELD[prop]().save(BUILD.DATA / "equipment", prop)
        report = BUILD._build(entry, sex)
        raw = (BUILD.DATA / "clips" / f"{name}-{sex}.bin").read_bytes()
        offset, = struct.unpack_from("<I", raw, 4)
        header = json.loads(raw[8:offset])
        station = header.get("stationary")
        if station:
            header["stationary"] = "unvrsl-" + station
            for ext in ("bin", "json"):
                shutil.copyfile(BUILD.DATA / "equipment" / f"{station}.{ext}",
                                destination / "equipment" / f"unvrsl-{station}.{ext}")
        text = json.dumps(header, separators=(",", ":")).encode()
        start = (8 + len(text) + 15) // 16 * 16
        (destination / "clips" / f"{name}-{sex}.bin").write_bytes(
            b"TTF1" + struct.pack("<I", start) + text.ljust(start - 8) + raw[offset:]
        )
        return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("upstream", type=Path)
    parser.add_argument("ids", nargs="*")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--manifest-only", action="store_true")
    args = parser.parse_args()
    upstream = args.upstream.resolve()
    load(upstream)
    if args.manifest_only:
        for id, row in SOURCES.items():
            print(json.dumps([id, row["id"], [share for _, share in row["muscles"]]]))
        return
    destination = ROOT / "assets/exercise-3d/variants"
    for folder in ("clips", "equipment"):
        (destination / folder).mkdir(parents=True, exist_ok=True)
    jobs = [(id, sex, destination) for id in (args.ids or SOURCES) for sex in ("male", "female")]
    with ProcessPoolExecutor(max_workers=args.workers, mp_context=get_context("spawn"),
                            initializer=load, initargs=(upstream,)) as pool:
        for report in pool.map(generate, jobs):
            print(report, flush=True)


if __name__ == "__main__":
    main()
