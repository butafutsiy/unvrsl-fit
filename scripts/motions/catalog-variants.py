"""UNVRSL FIT movement definitions based on the TalktoFit pose solver."""
from copy import deepcopy

import numpy as np
from lib import ALT, CHEST, GOBLET, HIPS, REP, V, Y, Z, alt, back_bar, ex, mirror, unit
from gear import BLUE, DARK, FRAME, PAD, RUBBER, STEEL
from sets import a_squat as squats, b_lunge as lunges, c_legs as legs, d_hinge as hinges, e_glutes as glutes
from sets import f_bench as bench, g_push as push, i_raise as raises, j_arms as arms
from sets import k_rows as rows, l_pulls as pulls, m_core as core, r_cardio as cardio
import lib

CLIPS = {}


def register(id, slug, create):
    before = len(lib.ALL)
    create()
    assert len(lib.ALL) == before + 1
    entry = lib.ALL[-1]
    entry["id"] = "unvrsl-" + slug
    CLIPS[id] = entry


def adapt(id, slug, base_id, *, base=None, keys=None, modes=None, **changes):
    """Reuse a solver setup with explicit alterations to equipment or motion."""
    original = next(row for row in lib.ALL if row["id"] == base_id)
    entry = deepcopy(original)
    entry["id"] = "unvrsl-" + slug
    spec = entry["spec"]
    if base:
        spec["base"].update(base)
    if keys:
        spec["keys"] = [keys(pose.copy(), index) for index, pose in enumerate(spec["keys"])]
    if modes:
        spec["modes"].update(modes)
    entry.update(changes)
    CLIPS[id] = entry


# Presses retain the incline, grip direction and grip width of the catalog entry.
for id, slug, angle, width, offset in (
    ("og:1625", "smith-decline-narrow-press", -18, .115, -.18),
    ("og:1309", "smith-decline-wide-press", -18, .267, -.16),
    ("og:1308", "smith-flat-wide-press", 0, .267, -.12),
):
    register(id, slug, lambda: bench.smith_press(slug, bench.CH, angle, y=offset, gw=width))
for id, slug, angle, width, reverse, low in (
    ("og:1257", "barbell-incline-underhand-press", 30, .150, True, -.10),
    ("og:1719", "barbell-incline-narrow-press", 30, .115, False, -.10),
    ("og:1256", "barbell-decline-underhand-press", -18, .150, True, -.19),
):
    register(id, slug, lambda: bench.bar_press(
        slug, bench.INC if angle > 0 else bench.CH, angle, gw=width, low=low,
        top=bench.over(angle, .09, .59), th=(1, 0, 0) if reverse else (-1, 0, 0),
        el=(.26, -.85, -.30) if reverse else (.45, -1, -.4)))

# Single-arm presses explicitly keep the unloaded hand out of the movement.
REST_ARM = dict(uR=(.25, -1, .10), elR=(.55, 0, -1), ebR=25, twR=85)
for id, slug, base_id in (
    ("og:1289", "single-arm-incline-dumbbell-press", "dumbbell-incline-bench-press"),
    ("og:1298", "single-arm-kettlebell-floor-press", "kettlebell-floor-press"),
):
    adapt(id, slug, base_id, base=REST_ARM, held="L", modes={"armL": "ik", "armR": "fk"})


def smith_forward(g):
    squats.smith(g)
register("og:0769", "smith-forward-lunge", lambda: lunges.lunge(
    "Smith forward lunge", lunges.M, {}, lunges.fwd(far=.54, lean=6), lunges.BACK,
    gear=smith_forward, zpin="hands", **lunges.BB))
register("og:0114", "barbell-step-up", lambda: lunges.stepup(
    "Barbell step-up", lunges.M, lunges.BACK, h=.36, **lunges.BB))
adapt("og:1435", "barbell-low-bar-squat", "barbell-squat",
      base={**back_bar(-.064, -.16), "fw": .126, "fo": 23},
      keys=lambda pose, i: {**pose, "lean": 5 if i == 0 else 48})
adapt("og:0063", "barbell-narrow-squat", "barbell-squat",
      base=dict(fw=.069, fo=10, kn=(.13, 0, 1)))
adapt("og:3142", "smith-sumo-squat", "smith-machine-squat",
      base=dict(fw=.225, fo=38, kn=(.68, 0, 1)))
register("og:0740", "wide-45-degree-leg-press", lambda: legs.legpress(
    "Wide 45 degree leg press", "q g.85 ad.65 h.35", x=.24))
register("og:1459", "dumbbell-romanian-deadlift", lambda: hinges.dumb(
    "Dumbbell Romanian deadlift", hinges.HM, 66, .055, low=hinges.NEAR(.24)))
adapt("og:0752", "smith-deadlift", "barbell-deadlift", gear=squats.smith, modes={"zpin": "hands"})
adapt("og:0749", "smith-good-morning", "good-mornings", gear=squats.smith, modes={"zpin": "hands"})
adapt("og:0762", "smith-rear-delt-row", "barbell-rear-delt-row",
      gear=squats.smith, modes={"zpin": "hands"})
adapt("og:0775", "smith-upright-row", "barbell-upright-row", gear=squats.smith, modes={"zpin": "hands"})
adapt("og:0746", "smith-behind-body-shrug", "barbell-behind-the-back-30-degree-shrug",
      gear=squats.smith, modes={"zpin": "hands"})
adapt("og:0305", "decline-dumbbell-shrug", "dumbbell-shrug",
      base={**raises.SEATB, "lean": -26, "u": (.22, -1, .12)},
      gear=lambda g: g.bench(False), modes={"root": "fix"})

# Loads travel with the athlete rather than floating in the frame.
def dip_belt(g):
    push.bars(g)
    center = lambda i: g.at("hips", i)
    plate = lambda i: center(i) + V(0, -.36, .12)
    for side in (-1, 1):
        g.rod(lambda i, side=side: center(i) + V(side * .13, 0, .08), plate, .008, STEEL)
    g.move(0, .30, .30, RUBBER, lambda i: plate(i) - V(0, 0, .018), lambda i: plate(i) + V(0, 0, .018))
adapt("canon:weighted_dip", "weighted-parallel-dip", "parallel-bar-dips", gear=dip_belt)

def pushup_plate(g):
    center = lambda i: g.at("waist", i) + V(0, .14, .14)
    g.move(0, .32, .32, DARK, lambda i: center(i) - Y * .02, lambda i: center(i) + Y * .02)
adapt("canon:weighted_pushup", "weighted-floor-pushup", "push-up", gear=pushup_plate)
register("canon:weighted_hyperextension", "plate-back-extension", lambda: glutes.backext(
    "Plate back extension", glutes.BM, 45, 46, 106,
    {**GOBLET, "h": (-.14, -.11, .16), "hd": None}, prop="plate-front", arm="ik"))

adapt("og:0285", "alternating-dumbbell-biceps-curl", "dumbbell-curl",
      keys=lambda pose, i: pose)
# An alternating curl uses separate key poses for the two arms.
curl = CLIPS["og:0285"]
curl["spec"]["keys"] = arms.alternate(*curl["spec"]["keys"])
curl["spec"]["times"] = ALT
curl["seconds"] = 4.8
register("og:0245", "underhand-lat-pulldown", lambda: pulls.pd(
    "Underhand lat pulldown", pulls.LAT, gw=.145, th=pulls.UN, el=(.15, -.95, .18)))
register("og:0177", "rope-lat-pulldown", lambda: pulls.pd(
    "Rope lat pulldown", pulls.LAT, gw=.142, th=(0, .4, -1), a=(.49, .15), b=(-.065, .18),
    el=(.38, -.85, .08), gear=pulls.pd_seat(rows.ropeh)))
register("og:0082", "barbell-wrist-extension", lambda: arms.wrist(
    "Barbell wrist extension", "fa", 175, "bar-light", None))
adapt("og:1411", "barbell-wrist-flexion-on-bench", "barbell-wrist-curl")
def floor_calf(id, slug, name, grip=None, **options):
    register(id, slug, lambda: ex(
        name, "ca", [dict(fp=0), dict(fp=32)], 2.8, (.05, .40, .52, .93),
        {**glutes.EDGE, **HIPS, **(grip or {}), "hip": (0, 0, .055), "drop": -1},
        ball=True, root="high", raised=lambda scale: .035 * scale, camera=(1, .2, .55), **options))

floor_calf("og:1373", "standing-calf-raise", "Standing calf raise")
floor_calf("og:1370", "barbell-calf-raise", "Barbell calf raise",
           grip=back_bar(), prop="bar-heavy", arm="bar", barf="back")
adapt("og:1379", "seated-dumbbell-calf-raise", "seated-calf-raise")
adapt("og:0795", "standing-bodyweight-leg-curl", "hamstring-curl",
      gear=lambda g: g.post(g.grip("R", 0)))
adapt("og:0846", "weighted-russian-twist", "dumbbell-russian-twist")
adapt("canon:tbar_row", "lever-t-bar-row", "machine-plate-loaded-t-bar-row")

# Stability and torso exercises use their own body and support positions.
adapt("og:2466", "cross-body-mountain-climber", "mountain-climber",
      keys=lambda pose, i: {**pose, **({"haL": -19, "pturn": -8} if i == 0 else
                                     {"haR": -19, "pturn": 8} if i == 2 else {})})
adapt("og:0464", "forearm-plank", "front-plank-on-elbows")
register("og:0262", "cross-body-crunch", lambda: core.floor(
    "Cross-body crunch", "co ob.9",
    alt(dict(lean=-87, bend=0), dict(lean=-84, bend=37, twist=23, nod=10)),
    4.2, ALT, {**core.FEET, **lib.HEAD}))
adapt("og:1774", "side-plank-hip-abduction", "elbow-side-plank",
      keys=lambda pose, i: {**pose, "haR": 3 if i == 0 else 31})

def behind_bench(g):
    point = g.at("shoulderL") * V(0, 1, 1)
    g.slab(point - V(0, .08, .02), Y, (1.0, .32, .09))
    g.feet(point - V(0, .08, .02), point[2] - .12, point[2] + .12)
adapt("og:3523", "bodyweight-hip-thrust-on-bench", "barbell-hip-thrust",
      prop=None, held=None, gear=behind_bench,
      base=CHEST, modes={"arm": "fk"})

def smith_bridge(g):
    hinges.bench_across(g)
    hinges.on_hips(g)
    squats.smith(g)
adapt("unvrsl:hip-thrust-smith", "smith-machine-hip-thrust", "barbell-hip-thrust",
      gear=smith_bridge)
register("og:3561", "marching-glute-bridge", lambda: hinges.bridge(
    "Marching glute bridge", hinges.GM,
    keys=alt(hinges.down_(23), hinges.down_(23, fyL=.24, fzL=-.18, fpL=5)),
    sec=4.8))
CLIPS["og:3561"]["spec"]["times"] = ALT


def reverse_extension_bench(g):
    c = g.pad(("chest", "pelvis"), Y, (.46, .95, .09),
              centre=g.at("hips") + V(0, 0, .44))
    g.feet(c, c[2] - .36, c[2] + .36)
adapt("og:1423", "flat-bench-reverse-hyperextension", "reverse-hyperextension", gear=reverse_extension_bench)
register("og:3667", "side-lying-hip-adduction", lambda: ex(
    "Side-lying hip adduction", "ad co.3",
    [dict(haL=-4), dict(haL=-23)], 3.0, REP,
    {**lib.SIDELIE, "floor": .031, "haR": 23, "hfR": 77, "kbR": 96,
     "hfL": 0, "kbL": 5, "apL": 0},
    **{**glutes.SIDE, "gear": glutes.sidemat, "leg": "fk",
       "on": ("pelvis", "chest", "thighL", "shinL", "footR")}))

def adduction_cable(g):
    pulley = g.side_tower(-.96, .18)
    g.cable(pulley, g.cuff("L"))
adapt("og:0168", "standing-cable-hip-adduction", "cable-hip-abduction",
      keys=lambda pose, i: dict(haL=28 if i == 0 else -12, side=0, pside=0), gear=adduction_cable)
adapt("canon:captain_leg_raise", "captains-chair-straight-leg-raise", "captains-chair-knee-raise",
      keys=lambda pose, i: {**pose, "kb": 6, "hf": -1 if i == 0 else 93})
adapt("og:1761", "alternating-oblique-hanging-knee-raise", "hanging-knee-raises",
      keys=lambda pose, i: {**pose, "pturn": 29 if i else 0, "twist": -16 if i else 0})
oblique = CLIPS["og:1761"]
oblique["spec"]["keys"].append(mirror(oblique["spec"]["keys"][1]))
oblique["spec"]["times"] = ALT
oblique["seconds"] = 5.2

def crunch_ball(g):
    center = g.at("waist")[2] - .11
    radius = .32
    g.fix(2, 2 * radius, 2 * radius, BLUE, V(0, 0, center), V(0, 2 * radius, center))
register("og:0271", "stability-ball-crunch", lambda: ex(
    "Stability ball crunch", "co ob.45", [dict(lean=-109, bend=-9), dict(lean=-84, bend=29, nod=10)],
    3.2, REP, {**lib.HEAD, "hip": (0, .60, -.38), "fw": .155, "fz": .20, "fo": 12, "kn": (.2, .4, 1)},
    root="fix", gear=crunch_ball, camera=(1, .24, .58)))

# Cable accessories and hammer-style levers follow the existing machine solver.
adapt("og:1350", "seated-machine-row", "machine-neutral-row")
adapt("canon:one_arm_machine_row", "one-arm-seated-machine-row", "hammer-strength-single-arm-iso-lateral-row")
register("og:0571", "close-grip-seated-machine-row", lambda: rows.mrow(
    "Close-grip seated machine row", rows.RM, (-.095, -.12, .59), (-.065, -.24, .12),
    (0, 1, 0), (.16, -.72, -1), (.62, .42), dict(plates=False)))
adapt("og:0049", "incline-chest-supported-barbell-row", "seal-row", base=dict(lean=57, hip=(0, .66, -.20)),
      gear=rows.prone_incline(), keys=lambda pose, i: {**pose, "bar": bench.over(33, .06 if i == 0 else .12, .61 if i == 0 else .18)})
adapt("og:0203", "rope-rear-delt-row", "cable-rope-face-pulls",
      keys=lambda pose, i: {**pose, "h": (.03, -.08 if i else -.10, .24 if i else .60)})
adapt("og:3697", "kneeling-rope-rear-delt-row", "cable-rope-kneeling-face-pull",
      keys=lambda pose, i: {**pose, "h": (.03, -.09 if i else -.12, .24 if i else .59)})
adapt("og:2300", "inverted-row-with-bent-knees", "inverted-row",
      base={"kb": 55, "hf": 18, "pin": (0, .075, .87), "ap": 9})

def seated_press_cables(g):
    raises.bench_seat(g)
    for side, arm in squats.SIDES_:
        pulley = g.side_tower(side * 1.08, .76, -.45)
        g.cable(pulley, g.d_handle(arm, pulley))
register("og:2144", "seated-cable-chest-press", lambda: ex(
    "Seated cable chest press", "ch fd.6 tr.55",
    [dict(h=(.10, -.10, .05)), dict(h=(-.04, -.073, .64))], 3.3, REP,
    {**raises.SEATB, "el": (.77, -.6, -.2), "th": (-.95, .14, .2)}, arm="ik",
    root="fix", rig="grip", gear=seated_press_cables, camera=(.58, .24, 1)))
adapt("og:0171", "incline-cable-chest-fly", "dumbbell-incline-chest-fly", prop=None, held=None,
      gear=bench.cables(.20, bench=True, x=1.13))

def dual_lateral_cables(g):
    for side, arm in squats.SIDES_:
        pulley = g.side_tower(-side * .92, .17, .18)
        g.cable(pulley, g.d_handle(arm, pulley))
adapt("og:0178", "dual-cable-lateral-raise", "dumbbell-lateral-raise", prop=None, held=None,
      gear=dual_lateral_cables)

def supported_lateral(g):
    hand = g.grip("R", 0)
    g.tube(hand - Y * .10, hand + Y * .20, .018)
    g.beam(hand * V(1, 0, 1), hand + Y * .20, .055)
    g.box(hand * V(1, 0, 1) + Y * .035, (.45, .07, .40))
adapt("og:0356", "supported-one-arm-dumbbell-lateral-raise", "dumbbell-lateral-raise",
      held="L", base=dict(hR=(.44, 1.10, .22), thR=(0, 1, 0), elR=(.75, -.5, -.2)),
      modes=dict(armL="fk", armR="ik", hand="w"), gear=supported_lateral)
register("og:2470", "floor-lying-dumbbell-rear-delt-fly", lambda: ex(
    "Floor-lying dumbbell rear-delt fly", raises.RM,
    [dict(u=(.94, .09, .18), el=(.5, -.8, -.2), eb=12, tw=50),
     dict(u=(.91, -.03, -.29), el=(.35, -.5, -.65), eb=15, tw=52)],
    3.2, REP, {**glutes.SUP, "floor": .024, "nod": -8},
    root="rest", on=("pelvis", "chest", "thigh"), leg="fk", af="c",
    prop="dumbbell-small", held="LR", gear=lambda g: g.mat(-1.0, 1.15),
    camera=(1, .32, .55)))

# Variants that use a single handle, or a straight bar rather than an EZ bar.
def single_low_cable(g):
    p = g.tower(g.at("hips")[2] + .84, .19, back=1)
    g.cable(p, g.d_handle("L", p))
adapt("og:0190", "single-arm-low-cable-curl", "dumbbell-standing-single-arm-curl",
      prop=None, held=None, gear=single_low_cable)
register("og:0059", "barbell-preacher-curl", lambda: arms.pre(
    "Barbell preacher curl", prop="bar-light", held=None, tw=6))
def cable_preacher(g):
    arms.over_bench(g)
    single_low_cable(g)
adapt("og:1633", "one-arm-cable-preacher-curl", "dumbbell-single-arm-incline-bench-preacher-curl",
      prop=None, held=None, gear=cable_preacher)
register("og:0089", "seated-concentrated-barbell-curl", lambda: arms.curl(
    "Seated concentrated barbell curl", keys=[dict(eb=12), dict(eb=115)], prop="bar-light",
    base={**raises.SEATB, "lean": 30, "u": (-.07, -1, .20), "el": (.35, 0, -1),
          "tw": 8, "gw": .105, "fw": .22, "fo": 25}, gear=raises.bench_seat, root="fix"))
adapt("og:0306", "decline-one-arm-dumbbell-triceps-extension", "dumbbell-decline-skullcrusher",
      base=REST_ARM, held="L", modes={"armL": "fk", "armR": "fk"})
# The cable tether anchors above the hand; extensions occur one arm at a time.
def one_arm_pushdown(g):
    pulley = g.tower(.72, 1.66, back=1)
    g.cable(pulley, g.d_handle("L", pulley))
adapt("og:0149", "single-arm-cable-triceps-extension", "cable-single-arm-rope-pushdown",
      gear=one_arm_pushdown)

# External loading and close-grip support attachments.
adapt("og:0015", "close-grip-assisted-pullup", "machine-assisted-pull-up",
      base=dict(gw=.103, th=(0, 1, -.2), el=(.32, -.90, -.12)))

def chest_assist(g):
    push.bars(g)
    knee = lambda i: (g.at("kneeL", i) + g.at("kneeR", i)) / 2 - Y * .075
    g.move(1, .38, .32, PAD, lambda i: knee(i) - Y * .065, knee)
    g.rod(knee, lambda i: V(0, knee(i)[1], -.72), .026, FRAME)
    g.beam([0, .03, -.72], [0, 1.65, -.72], .085)
    g.box([0, .035, -.72], [.56, .07, .54])
adapt("og:0009", "assisted-chest-dip", "parallel-bar-dips", base=dict(kb=91, hf=25), gear=chest_assist)
adapt("og:0129", "bent-knee-bench-dip", "bench-dips", base=dict(fz=.57, fp=-11))

def cable_deadlift(g):
    pulley = g.tower(.86, .24, back=1)
    arms.straight(g, pulley)
adapt("og:0157", "low-cable-deadlift", "barbell-deadlift", prop=None, gear=cable_deadlift,
      modes=dict(arm="hang"))
adapt("og:0578", "plate-loaded-lever-deadlift", "lever-romanian-deadlift-plate-loaded",
      keys=lambda pose, i: {**pose, "drop": .165 if pose.get("lean", 0) > 20 else .004})
adapt("og:0580", "lever-machine-shrug", "standing-calf-raise-machine-shrug")
adapt("og:0220", "low-cable-shrug", "cable-30-degree-shrug", base=dict(lean=3, drop=.01))
adapt("og:0533", "front-rack-kettlebell-squat", "dumbbell-front-squat",
      prop="kettlebell-rack", base=dict(tw=105))
adapt("canon:kettlebell_snatch", "single-arm-kettlebell-snatch", "single-arm-dumbbell-snatch",
      prop="kettlebell-rack")

# Rail, floor contact and accessories for the smaller equipment variants.
adapt("og:1393", "single-leg-smith-calf-raise", "smith-machine-calf-raise",
      base=dict(fwR=.035, fwL=.10, kbL=59, hfL=8, fzL=-.24, haL=5),
      modes=dict(legL="fk", lf="w", stand="R"))
register("og:1385", "lever-squat", lambda: legs.legpress(
    "Lever squat", "q g.8 ad.4 h.35", a=18, recline=-35, lie_=50, hip=(0, .49, -.48), lo=.46, plates=False))

def kneeling_curl_machine(g):
    g.flat_bench(.68, .10, ("shinL",), .10)
    r = g.roller(.90, -.068, "R")
    pivot = g.at("kneeR")
    g.lever(pivot, r, pivot[0] + .18)
    g.beam(pivot + V(.18, -.07, 0), pivot * V(1, 0, 1) + V(.18, .04, 0), .06)
    g.box(pivot * V(1, 0, 1) + V(.18, .035, 0), (.48, .07, .66))
register("og:0582", "kneeling-one-leg-curl-machine", lambda: ex(
    "Kneeling one-leg curl machine", "h ca.4",
    [dict(kbR=30), dict(kbR=111)], 3.2, REP,
    dict(hip=(0, .996, -.12), lean=41, hfL=53, kbL=110, apL=32,
         hfR=12, kbR=30, haR=5, **CHEST), root="fix", leg="fk", lf="w",
    gear=kneeling_curl_machine, camera=(1, .24, .62)))


def wall_sprint(g):
    z = g.grip("R", 0)[2] + .065
    g.box([0, .99, z], [1.32, 1.98, .075], 0xCDD5D9, .01)


def wall_knees(phase):
    def foot(q):
        lift = max(0., cardio.sin(q))
        return dict(fz=.30 * lift - .19, fy=.53 * lift, fp=19 * (1 - lift))
    return {**cardio.both(foot(phase), foot(phase + .5)), "drop": .017}


register("og:3636", "wall-supported-high-knees", lambda: cardio.cycle(
    "Wall-supported high knees", "hf q.9 ca.8 g.5 co.5", wall_knees, .72,
    base=dict(fw=.061, lean=33, h=(.175, 1.30, .65), th=(-.3, .9, .05),
              el=(.5, -.8, -.3), kn=(.08, .1, 1)),
    arm="ik", hand="w", rig="palm", gear=wall_sprint, camera=(1, .19, -.45)))


BIKE_AXLE = (.37, .49)
BIKE_CRANK = .148


def recumbent_pose(phase):
    def foot(q):
        return dict(fy=BIKE_AXLE[0] + BIKE_CRANK * cardio.cos(q) + .032,
                    fz=BIKE_AXLE[1] + BIKE_CRANK * cardio.sin(q) - .087,
                    fp=-14 + 12 * cardio.sin(q))
    return cardio.both(foot(phase), foot(phase + .5))


def recumbent_frame(g):
    h = g.at("hips")
    seat = g.seat((.40, .37, .072), slide=.025)
    g.pad(("chest", "belly"), (0, .47, .883), (.37, .55, .077), color=PAD)
    g.beam([0, .06, -.69], [0, .06, .83], .072)
    for z in (-.67, .81):
        g.box([0, .035, z], [.62, .07, .085], FRAME, .016)
    g.beam([0, .06, seat[2]], seat, .085)
    g.beam([0, .12, h[2]], [0, 1.04 * g.S, h[2] - .35 * g.S], .055)
    axle = V(0, *BIKE_AXLE) * g.S
    g.beam([0, .06, axle[2]], axle, .12)
    g.fix(0, .37, .37, DARK, axle - V(.07, 0, 0), axle + V(.07, 0, 0))
    g.beam([0, .06, .78], [0, 1.05 * g.S, .70], .045)
    g.box([0, 1.04 * g.S, .70], [.29, .13, .052], DARK, .016)
    for sign, side in ((-1, "L"), (1, "R")):
        pedal = lambda i, side=side: g.sole(side, i, .018, .035)
        center = axle + V(sign * .073, 0, 0)
        g.move(1, .023, .030, STEEL, lambda i, center=center: center, pedal)
        g.move(1, .12, .026, DARK,
               lambda i, side=side: g.sole(side, i, .018, -.025),
               lambda i, side=side: g.sole(side, i, .018, .103))
        grip = g.grip(side, 0)
        g.beam(grip, grip * V(1, 0, 1) + V(0, seat[1], 0), .025)
        g.tube(grip - .07 * Z, grip + .07 * Z, .016, RUBBER)


register("cardio:recumbent-bike", "recumbent-stationary-bike", lambda: cardio.cycle(
    "Recumbent stationary bike", cardio.CYC, recumbent_pose, .95,
    base=dict(hip=(0, .56, -.32), lean=-28, bend=5, nod=22, fw=.073,
              fo=2, kn=(.07, .7, 1), h=(.223, .65, -.21), th=(0, 1, .2), el=(.6, -.3, -1)),
    root="fix", arm="ik", hand="w", rig="grip", gear=recumbent_frame, camera=(1, .16, .52)))


def stepper_pose(phase):
    def foot(q):
        return dict(fz=.02 + .03 * cardio.cos(q), fy=.213 + .102 * cardio.cos(q),
                    fp=2 - 12 * cardio.cos(q))
    return {**cardio.both(foot(phase), foot(phase + .5)), "drop": -.029 + .010 * cardio.cos(2 * phase)}


def stepper_frame(g):
    g.box([0, .045, .12], [.59, .09, .83], FRAME, .018)
    g.beam([0, .07, .49], [0, 1.37 * g.S, .39], .074)
    g.box([0, 1.38 * g.S, .38], [.28, .17, .068], DARK, .020)
    for sign, side in ((-1, "L"), (1, "R")):
        grip = g.grip(side, 0)
        g.tube(grip - .078 * Z, grip + .078 * Z, .017, RUBBER)
        g.beam(grip + .08 * Z, V(0, grip[1], .45), .036)
        pivot = V(sign * .13, .22, .40)
        heel = lambda i, side=side: g.sole(side, i, .021, -.13)
        toe = lambda i, side=side: g.sole(side, i, .021, .18)
        g.move(1, .15, .043, DARK, heel, toe)
        g.move(1, .042, .042, FRAME, lambda i, pivot=pivot: pivot, heel)


register("cardio:stepper", "cardio-stepper", lambda: cardio.cycle(
    "Cardio stepper", "q g.85 ca.8 h.6", stepper_pose, 1.45,
    base=dict(fw=.068, lean=9, fo=3, h=(.22, 1.36, .34),
              th=(0, 1, .3), el=(.5, -.9, -.3), kn=(.10, .1, 1)),
    arm="ik", hand="w", rig="grip", gear=stepper_frame, camera=(1, .14, .54)))


def deck_height(z):
    return .135 + .26 * (z + .12) ** 2


def curved_run(phase):
    pose = cardio.gait(L=.32, B=.38, lean=12, arms=35)(phase)
    for side in "LR":
        z = pose["fz" + side]
        pose["fy" + side] += deck_height(z)
        pose["fp" + side] -= np.degrees(np.arctan(.52 * (z + .12)))
    pose["drop"] -= deck_height(0) / 1.82
    return pose


def curved_deck(g):
    for z in np.linspace(-.82, .88, 30) * g.S:
        y = deck_height(z / g.S) * g.S
        slope = .52 * (z / g.S + .12)
        direction = unit(V(0, slope, 1)) * (.03 * g.S)
        center = V(0, y - .018, z)
        g.beam(center - direction, center + direction, .56, .037, DARK)
        for side in (-1, 1):
            rail = center + V(side * .31, -.069, 0)
            g.beam(rail - direction, rail + direction, .064, .15, FRAME)
    for side in (-1, 1):
        for z in (-.77, .77):
            g.beam(V(side * .31, .035, z), V(side * .31, .20, z), .068)
        post = V(side * .355, .25, .79)
        grip = V(side * .355, 1.35 * g.S, .63)
        g.beam(post, grip, .058)
        g.tube(grip, grip - V(0, .033, .41), .018, RUBBER)
    g.box([0, 1.38 * g.S, .63], [.34, .18, .07], DARK, .021)


register("cardio:curved-treadmill", "curved-manual-treadmill", lambda: cardio.cycle(
    "Curved manual treadmill", cardio.RUNM, curved_run, .75,
    base=cardio.GB, rig="palm", gear=curved_deck, camera=(1, .16, .52)))
