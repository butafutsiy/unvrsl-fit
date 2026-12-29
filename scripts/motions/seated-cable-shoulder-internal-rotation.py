"""Generate the UNVRSL FIT clip with the pinned TalktoFit checkout's solver.

Usage: python scripts/motions/seated-cable-shoulder-internal-rotation.py ../upstream
"""
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
UPSTREAM = Path(sys.argv[1]).resolve()
REVISION = "61230a8e997d0199d31db7978fc77ba22f13c1dd"
MOTION_ID = "unvrsl-seated-cable-shoulder-internal-rotation"

def generate():
    assert subprocess.check_output(
        ["git", "-C", str(UPSTREAM), "rev-parse", "HEAD"], text=True
    ).strip() == REVISION
    os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
    sys.path.insert(0, str(UPSTREAM / "motions"))
    import build
    import lib
    import mistakes
    from sets.h_press import REST
    from sets.i_raise import bench_seat, SEATB

    def equipment(g):
        bench_seat(g)
        pulley = g.side_tower(-1.04, g.grip("L", 0)[1], g.grip("L", 0)[2] + .04)
        g.cable(pulley, g.d_handle("L", pulley))

    lib.ex(
        "Seated Cable Shoulder Internal Rotation",
        "ch.8 fd.55 la.35",
        [dict(elL=(-.74, 0, -.77)), dict(elL=(.69, 0, -.69))],
        3.4, lib.REP, {**SEATB, **REST, "uL": (.20, -1, .13), "ebL": 90, "twL": 92},
        id=MOTION_ID, rig="grip", root="fix", gear=equipment, camera=(-.52, .31, 1),
    )
    exercise = lib.ALL[-1]
    exercise["set"] = "i_raise"
    original_mistakes = mistakes.of

    def motion_mistakes(entry):
        if entry["id"] != MOTION_ID:
            return original_mistakes(entry)
        return [
            mistakes.M("away", "Elbow leaves the side", "elbows", "home",
                       mistakes.add(1, .15, "L", u=(.56, .06, .12))),
            mistakes.M("turn", "Torso twists", "torso", "home",
                       mistakes.add(1, 0, twist=23)),
            mistakes.TEMPO,
        ]

    mistakes.of = motion_mistakes
    destination = ROOT / "assets/exercise-3d/custom"
    with tempfile.TemporaryDirectory() as work:
        build.DATA = Path(work)
        for folder in ("clips", "equipment"):
            (build.DATA / folder).mkdir()
            (destination / folder).mkdir(parents=True, exist_ok=True)
        for sex in ("male", "female"):
            print(build._build(exercise, sex), flush=True)
            file = build.DATA / "clips" / f"{MOTION_ID}-{sex}.bin"
            raw = file.read_bytes()
            offset, = struct.unpack_from("<I", raw, 4)
            header = json.loads(raw[8:offset])
            station = header.get("stationary")
            if station:
                renamed = "unvrsl-" + station
                header["stationary"] = renamed
                for ext in ("bin", "json"):
                    shutil.copyfile(build.DATA / "equipment" / f"{station}.{ext}",
                                    destination / "equipment" / f"{renamed}.{ext}")
            text = json.dumps(header, separators=(",", ":")).encode()
            start = (8 + len(text) + 15) // 16 * 16
            target = destination / "clips" / file.name
            target.write_bytes(b"TTF1" + struct.pack("<I", start) + text.ljust(start - 8) + raw[offset:])

if __name__ == "__main__":
    generate()
