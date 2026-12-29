"""Exact `rebuilt` Python reimplementation of Windows BDS 1.26.71.1
movement, friction, fall damage, elytra, firework, swimming, fluid flow,
bubble column, air supply/Respiration, and Riptide math.

Target binary: bedrock_server.exe 1.26.71.1
SHA-256: B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0
Paired static notes:
  - native-notes/bds-1-26-71-movement-and-elytra.md
  - native-notes/bds-1-26-71-swimming-and-fluids.md
  - native-notes/bds-1-26-71-physics-combat-gaps.md
Status: rebuilt (in-game observation pending)
"""

from __future__ import annotations

import math
import struct
from dataclasses import dataclass
from typing import Dict, Optional, Sequence, Tuple

_F32_STRUCT = struct.Struct("<f")


def f32(value: float) -> float:
    """Round a Python float to IEEE-754 float32 precision."""
    return _F32_STRUCT.unpack(_F32_STRUCT.pack(float(value)))[0]


def clamp_f32(value: float, lo: float, hi: float) -> float:
    v = f32(value)
    lo32 = f32(lo)
    hi32 = f32(hi)
    if v < lo32:
        return lo32
    if v > hi32:
        return hi32
    return v


# Shared 65,536-entry float32 sine LUT matching BSS 0xdf77e40
LUT_RAD_TO_IDX = f32(10430.3779)      # 0xb7f97ec
LUT_COS_OFFSET = 16384                # 0xb7f9804
DEG_TO_RAD = f32(0.0174532924)        # 0xb7f9798
NEG_DEG_TO_RAD = f32(-0.0174532924)   # 0xb7f9910
RAD_TO_DEG = f32(57.2957764)          # 0xb7f979c

SIN_LUT: Tuple[float, ...] = tuple(
    f32(math.sin(i * (2.0 * math.pi / 65536.0))) for i in range(65536)
)


def lut_sin(radians: float) -> float:
    idx = int(f32(f32(radians) * LUT_RAD_TO_IDX)) & 0xFFFF
    return SIN_LUT[idx]


def lut_cos(radians: float) -> float:
    idx = (int(f32(f32(radians) * LUT_RAD_TO_IDX)) + LUT_COS_OFFSET) & 0xFFFF
    return SIN_LUT[idx]


# ---- Verified BDS 1.26.71.1 float32 constants ----

# Gravity & vertical drag
MOB_GRAVITY = f32(-0.08)                  # 0xb955b70
SLOW_FALLING_GRAVITY = f32(-0.01)         # 0xb8f99c4
GENERIC_VERT_DRAG = f32(0.98)             # 0xb892654
NON_MOB_GRAVITY = f32(-0.04)              # FallingBlock / ItemActor / ExperienceOrb
ITEM_WATER_BUOY_ADD = f32(0.0005)
ITEM_WATER_BUOY_TARGET = f32(0.06)
ITEM_WATER_BUOY_LERP = f32(0.01)
ITEM_WATER_DRAG = f32(0.99)
XP_ORB_GROUND_BOUNCE = f32(-0.5)

# Jump & auto-step
JUMP_BASE_VY = f32(0.42)                  # 0xb925a30
JUMP_FLUID_VY = f32(0.2)                  # 0xb7f97e8
JUMP_BOOST_STEP = f32(0.1)                # 0xb8a9ee8
JUMP_BLOCK_MULT = f32(0.6)                # 0xb88f124 (flag 0x40000000)
SPRINT_JUMP_BOOST = f32(0.2)              # 0xb7f97e8
JUMP_DELAY_TICKS = 10                     # 0xa @ 0x6dae823
JUMP_DELAY_BRANCH_VY = f32(0.15)          # 0x3e19999a
POWDER_SNOW_JUMP_VY = f32(0.2)            # 0x3e4ccccd
FLUID_JUMP_STEP_ALT = f32(0.028)          # 0xba8b5a0
FLUID_JUMP_STEP = f32(0.04)               # 0xb950b70
AUTO_STEP_TABLE: Tuple[float, float, float] = (
    f32(0.5625),                          # 9/16
    f32(1.0625),                          # 17/16
    f32(0.5625),                          # 9/16
)

# Friction, drag, acceleration, sprint, air control
BLOCK_FRICTION: Dict[str, float] = {
    "default": f32(0.6),                  # 0x1fcd507
    "ice": f32(0.98),                     # 0x46f1a38
    "packed_ice": f32(0.98),              # 0x95a21b3
    "frosted_ice": f32(0.98),             # 0x9ab5967
    "blue_ice": f32(0.989),               # 0x93f5238
    "slime": f32(0.8),                    # 0x94103c4
    "honey_block": f32(0.8),              # 0x945c2c4
}
CUSTOM_BLOCK_FRICTION_RANGE = (f32(0.0), f32(0.9))
SOUL_SAND_FRICTION_MULT = f32(1.225)      # 0xbb43390
AIR_DRAG = f32(0.91)                      # 0xba8c6e0 / 0xb915328
AIR_DRAG_COMPLEMENT = f32(0.0899999738)   # 0xba8c744 (1 - 0.91f)
BASE_GROUND_DRAG = f32(0.546000063)       # 0xb95db70 (0.6f * 0.91f)
FLT_EPSILON_SNAP = f32(1.1920929e-07)     # 0xb7f98b0
SPRINT_SPEED_BOOST_AMOUNT = f32(0.3)      # op 2 -> x1.3
AIR_CONTROL_NORMAL = f32(0.02)            # 0xb927f98[1]
AIR_CONTROL_SPRINT = f32(0.026)           # 0xb927f98[0]

# Fall damage / EPF / Honey / Lava / Landing blocks
EPF_MAX_CAP = 20
EPF_STEP = f32(-0.04)                     # 0xb9235d8
SAFE_FALL_DISTANCE = f32(3.0)             # 0xb8f7078 stores -3.0f
HAY_FALL_MULT = f32(0.2)                  # 0x46ef460 (0xb7f97e8)
HONEY_FALL_MULT = f32(0.5)                # 0x46ef576 (0xb78ff70)
BED_FALL_MULT = f32(0.5)                  # 0x69d6100 (0xb78ff70)
SLIME_FALL_MULT = f32(0.0)                # 0x4673790
DRIPSTONE_FALL_ADD = f32(2.0)             # 0x516d750 (0xb790358)
DRIPSTONE_DAMAGE_MULT = f32(2.0)          # 0x516d750 cause 0x1d (29)
LAVA_FALL_MULT = f32(0.5)                 # 0xb343540

# BlockLegacy vtable slot[126] (+0x3f0) bounce/restitution leaves
BLOCK_RESTITUTION: Dict[str, float] = {
    "slime": f32(1.0),                    # 0x982de0 (0xb6c1090)
    "bed": f32(0.75),                     # 0x69d8b90 (0xb7f9830)
    "hay_block": f32(0.0),                # 0x90bf90 (xorps)
    "honey_block": f32(-1.0),             # 0x46efb00 (0xb700270)
}

# LevitateSystem (0x6e56390)
LEVITATE_DRAG = f32(0.8)                  # 0xb8a1f30 (0x3f4ccccd)
LEVITATE_AMP_STEP = f32(0.01)             # 0xb8ab824 (0x3c23d70a)

# SneakingSystem (0x69c6e90) & ItemUseSlowdownSystem (0xb329460)
SNEAK_BASE_MULT = f32(0.3)                # 0xb7f9854
SWIFT_SNEAK_STEP = f32(0.15)              # 0xb7fb46c
ITEM_USE_DEFAULT_MULT = f32(0.35)         # 0xb927fa0 (NOT Java 0.2f!)

# Elytra & Firework
GLIDE_SLOW_DESCENT_VY = f32(-0.5)
GLIDE_RESET_FALL_DIST = f32(1.0)
GLIDE_LOOK_DIVISOR = f32(0.4)             # 0xb8ab818
GLIDE_COS_PITCH_GRAV = f32(0.75)
GLIDE_LIFT_MULT = f32(-0.1)               # 0xb8a9eec
GLIDE_CLIMB_FACTOR = f32(-0.04)           # 0xb9235d8
GLIDE_CLIMB_VY_SCALE = f32(3.2)           # 0xbb433b0
GLIDE_STEER_LERP = f32(0.1)               # 0xb8b7450
GLIDE_FIREWORK_ADD = f32(0.1)             # 0xb8a9ee8
GLIDE_FIREWORK_TARGET = f32(1.5)          # 0xb7f9858
GLIDE_FIREWORK_LERP = f32(0.5)            # 0xb78ff70
GLIDE_DRAG_XZ = f32(0.99)                 # 0xbb433c0[0]
GLIDE_DRAG_Y = f32(0.98)                  # 0xbb433c0[1]
GLIDE_INPUT_MIN_TICKS = 11                # 0xb @ 0x9eabdd2
GLIDE_INPUT_VY_ADD = f32(0.1)             # 0xb8b95c0[1]
ELYTRA_EVENT_INTERVAL_TICKS = 20          # ElytraFlightTimeTicksComponent 0x6fa788f

# LiquidBlock dynamic flow tick delays (0x9aa0371..0x9aa0403)
LIQUID_DELAY_WATER = 5
LIQUID_DELAY_LAVA_OVERWORLD = 30
LIQUID_DELAY_LAVA_NETHER = 10

# vanilla_1.26.70 player.json breathable defaults
PLAYER_BREATHABLE_TOTAL_SUPPLY_SEC = 15
PLAYER_BREATHABLE_SUFFOCATE_TIME_SEC = -1
PLAYER_BREATHABLE_INHALE_TIME_SEC = f32(3.75)
PLAYER_BREATHABLE_GENERATES_BUBBLES = False

# ReplayStatePolicy +0x20..+0x33 defaults (0x1eb4163..0x1eb418f)
REPLAY_POS_THRESHOLD = f32(0.5)
REPLAY_POS_ACCEPTANCE = f32(2.5e-5)
REPLAY_POS_PERSUASION = f32(0.005)
REPLAY_MODE_GATE = 0x02
REPLAY_MIN_CORRECTION_DELAY = 5
REPLAY_MAX_CONSECUTIVE_PERSUADES = 10
REPLAY_HISTORY_SIZE_TICKS = 40

# Swimming & water/lava
SWIM_START_LOOK_Y = f32(0.15)             # 0x0b7fb46c
SWIM_STOP_MOVE_LEN = f32(0.707106769)     # 0x0ba98f78 (1/sqrt(2))
SWIM_STOP_PITCH_DEG = f32(45.0)           # 0x0b96df08
SWIM_CTRL_LOOK_Y_THRESH = f32(-0.2)       # 0x0b7fb468
SWIM_CTRL_LERP_NORMAL = f32(0.06)         # 0x0ba98f70
SWIM_CTRL_LERP_DIVE = f32(0.085)          # 0x0ba98f74
SWIM_CTRL_LERP_OVERRIDE = f32(1.3)        # 0x0b925ae0
SWIM_AMOUNT_STEP = f32(0.1)               # 0x0b8a9ee8
WATER_DRAG_DEFAULT = f32(0.8)             # 0x0b8a1f30
WATER_DRAG_SPRINT = f32(0.9)              # 0x0b72984c
WATER_DRAG_VERTICAL = f32(0.8)            # 0x0ba8c730[1] (always fixed!)
WATER_LAVA_GRAVITY = f32(-0.02)           # 0x06e07c70 / 0x06e07f10
WATER_SINK_VY_DELTA = f32(-0.04)          # 0x070fe160
SURFACE_WALL_HOP_VY = f32(0.3)            # 0x06e040b0
SURFACE_WALL_HOP_PROBE = f32(0.6)         # 0x0b88f124
WATER_TRAVEL_DS_BASE = f32(0.7)           # 0x0b7fb440
WATER_TRAVEL_DS_SCALE = f32(0.3)          # 0x0b7f9854
DOLPHIN_SCAN_INTERVAL_TICKS = 60          # 0x3c @ 0x02f92810
DOLPHIN_SPEED_MULT = f32(2.0)             # 0x0b790358

# Fluid flow
FLOW_PUSH_WATER = f32(0.014)              # 0x0b8f8378
FLOW_PUSH_LAVA = f32(0.0035)              # 0x0b8f8374 (flat, no OW/Nether branch)
FLOW_FALLING_Y = f32(-6.0)                # 0x0bb2ebc0
FLOW_ZERO_EPS = f32(0.0001)               # 0x0b7f98d0

# Bubble columns
BUBBLE_SOUL_SURFACE_ADD = f32(0.1)        # 0x0b8a9ee8
BUBBLE_SOUL_SURFACE_CAP = f32(1.8)        # 0x0b948b64
BUBBLE_SOUL_SUBMERGED_ADD = f32(0.06)     # 0x0b915324
BUBBLE_SOUL_SUBMERGED_CAP = f32(0.7)      # 0x0b7fb440
BUBBLE_MAGMA_DEC = f32(0.03)              # 0x0b9777c4 (-0.03f)
BUBBLE_MAGMA_SURFACE_CAP = f32(-0.9)      # 0x0b9777c8
BUBBLE_MAGMA_SUBMERGED_CAP = f32(-0.3)    # 0x0b8f83d0

# Air supply / drowning / Riptide
ENCHANT_RESPIRATION = 6
ENCHANT_DEPTH_STRIDER = 7
ENCHANT_AQUA_AFFINITY = 8
EFFECT_HASTE = 3
EFFECT_MINING_FATIGUE = 4
EFFECT_WATER_BREATHING = 13
EFFECT_LEVITATION = 24
EFFECT_CONDUIT_POWER = 26
EFFECT_WEAVING = 33
DROWNING_DAMAGE = f32(2.0)                # 0x0b790358
TURTLE_HELMET_WATER_BREATHING_TICKS = 200 # 0x1759bf3 (10.0 s while not submerged)
LAVA_DRAG_FACTOR = f32(0.5)               # 0x6e3ba70 (0xb7fb480 / 0xb78ff70)
POST_IMPULSE_MIN_DELTA_Y = f32(7.0)       # 0x2f5ad11 (0xb88f180)
SOUL_SPEED_BASE_ADD = f32(0.03)           # 0x28d3f42 (0xb950d10)
SOUL_SPEED_PER_LEVEL_FACTOR = f32(0.35)   # 0x28d3f42 (0xb927fa0)
SOUL_SPEED_OP = 0                         # Addition (AttributeModifier ctor 0x2ac5cc0)
SOUL_SPEED_OPERAND = 2                    # Current
STUCK_WEB_MULT: Tuple[float, float, float] = (f32(0.25), f32(0.05), f32(0.25))      # 0x2f7e6c0
STUCK_WEAVING_WEB_MULT: Tuple[float, float, float] = (f32(0.5), f32(0.25), f32(0.5))  # 0xa074430
STUCK_POWDER_SNOW_MULT: Tuple[float, float, float] = (f32(0.9), f32(1.5), f32(0.9)) # 0x2f7e590
STUCK_BERRY_BUSH_MULT: Tuple[float, float, float] = (f32(0.8), f32(0.75), f32(0.8)) # 0xb1c8870
MINING_SPEED_PENALTY_DIV = f32(5.0)       # 0x29f8073 / 0x29f808d (0xb78fb58)
MINING_FATIGUE_BASE = 0.30000001192092896 # 0xb957c20 (double)0.3f
GLIDE_CRASH_SCALE = f32(10.0)             # 0x9eac210 (0xb7778b4)
GLIDE_CRASH_OFFSET = f32(3.0)             # 0x9eac210 (0xb8f7078 = -3.0f)
GLIDE_CRASH_CAUSE_THRESHOLD = f32(4.0)    # 0x9ecbcbc (0xb7eebb0)
GLIDE_CRASH_CAUSE_HIGH = 24               # 0x18 (> 4.0f)
GLIDE_CRASH_CAUSE_LOW = 25                # 0x19 (<= 4.0f)
RIPTIDE_OUTER_SCALE = f32(3.0)            # 0x0b7f9890
RIPTIDE_INNER_SCALE = f32(0.25)           # 0x0b7f98d4
RIPTIDE_DRY_VY_ADD = f32(0.08)            # 0x0b8b95d0
RIPTIDE_WET_DIV = f32(0.8)                # 0x0b8a1f30
RIPTIDE_WET_MULT = f32(0.98)              # 0x0b892654
RIPTIDE_ACTOR_FLAG_BIT = 56               # 0x38


# ---- Gravity & non-mob drag ----

def mob_gravity_per_tick(vy: float, *, has_slow_falling: bool = False) -> Tuple[float, bool]:
    """Mob/player gravity system (0x6e08220). Returns (gravity_delta, has_slow_falling_flag)."""
    if f32(vy) < 0.0 and has_slow_falling:
        return (SLOW_FALLING_GRAVITY, True)
    return (MOB_GRAVITY, False)


def fallback_vertical_tick(
    vy: float,
    *,
    has_no_gravity: bool = False,
    has_levitation: bool = False,
) -> float:
    """Generic actor vertical tick (0x348a476): (vy - 0.08f) * 0.98f unless NoGravity/Levitation."""
    vy32 = f32(vy)
    if has_no_gravity or has_levitation:
        return vy32
    return f32(f32(vy32 + MOB_GRAVITY) * GENERIC_VERT_DRAG)


def falling_block_tick(vx: float, vy: float, vz: float) -> Tuple[float, float, float]:
    """FallingBlock (0x4695410): -0.04f gravity, 0.98f drag on all 3 axes."""
    return (
        f32(f32(vx) * GENERIC_VERT_DRAG),
        f32(f32(f32(vy) + NON_MOB_GRAVITY) * GENERIC_VERT_DRAG),
        f32(f32(vz) * GENERIC_VERT_DRAG),
    )


def item_actor_tick(
    vx: float,
    vy: float,
    vz: float,
    *,
    on_ground: bool = False,
    in_water: bool = False,
    block_friction: float = 0.6,
) -> Tuple[float, float, float]:
    """ItemActor (0x4699d30): water buoyancy, -0.04f gravity, air/ground drag."""
    x, y, z = f32(vx), f32(vy), f32(vz)
    if in_water:
        y_tmp = f32(y + ITEM_WATER_BUOY_ADD)
        y = f32(y_tmp + f32(f32(ITEM_WATER_BUOY_TARGET - y_tmp) * ITEM_WATER_BUOY_LERP))
        x = f32(x * ITEM_WATER_DRAG)
        z = f32(z * ITEM_WATER_DRAG)
        return (x, y, z)
    y = f32(y + NON_MOB_GRAVITY)
    horiz_drag = f32(f32(block_friction) * GENERIC_VERT_DRAG) if on_ground else GENERIC_VERT_DRAG
    return (f32(x * horiz_drag), f32(y * GENERIC_VERT_DRAG), f32(z * horiz_drag))


def xp_orb_tick(
    vx: float,
    vy: float,
    vz: float,
    *,
    on_ground: bool = False,
    block_friction: float = 0.6,
) -> Tuple[float, float, float]:
    """ExperienceOrb (inferred 0x46919c0): -0.04f gravity, ground bounce -0.5f, 0.98f/f*0.98f drag."""
    x, y, z = f32(vx), f32(vy), f32(vz)
    y = f32(y + NON_MOB_GRAVITY)
    horiz_drag = f32(f32(block_friction) * GENERIC_VERT_DRAG) if on_ground else GENERIC_VERT_DRAG
    x = f32(x * horiz_drag)
    y = f32(y * GENERIC_VERT_DRAG)
    z = f32(z * horiz_drag)
    if on_ground:
        y = f32(y * XP_ORB_GROUND_BOUNCE)
    return (x, y, z)


# ---- Jump & Auto-Step ----

def mob_jump(
    vx: float,
    vy: float,
    vz: float,
    yaw_deg: float,
    *,
    in_fluid_or_special: bool = False,
    jump_boost_amplifier: Optional[int] = None,
    block_has_jump_mult: bool = False,
    is_sprinting: bool = False,
    base_override: Optional[float] = None,
) -> Tuple[float, float, float]:
    """MobJumpSystem (0x6dac860): base 0.42f/0.2f, Jump Boost, 0.6f block mult, sprint-jump 0.2f."""
    x, y, z = f32(vx), f32(vy), f32(vz)
    if base_override is not None:
        base = f32(base_override)
    else:
        base = JUMP_FLUID_VY if in_fluid_or_special else JUMP_BASE_VY

    boost = f32(0.0)
    if jump_boost_amplifier is not None:
        boost = f32(f32(float(jump_boost_amplifier + 1)) * JUMP_BOOST_STEP)

    mult = JUMP_BLOCK_MULT if block_has_jump_mult else f32(1.0)
    target_vy = f32(f32(base + boost) * mult)
    if target_vy > y:
        y = target_vy

    if is_sprinting:
        yaw_rad = f32(f32(yaw_deg) * DEG_TO_RAD)
        x = f32(x - f32(lut_sin(yaw_rad) * SPRINT_JUMP_BOOST))
        z = f32(z + f32(lut_cos(yaw_rad) * SPRINT_JUMP_BOOST))

    return (x, y, z)


def auto_step_height(variant: int = 0) -> float:
    """VariableMaxAutoStepSystem table 0xba98898 = [0.5625f, 1.0625f, 0.5625f]."""
    return AUTO_STEP_TABLE[variant % len(AUTO_STEP_TABLE)]


# ---- Friction, Drag, Accel Cube, Sprint, Air Control ----

def clamp_custom_block_friction(value: float) -> float:
    """JSON block_friction component (0x69fb820): clamped to [0.0f, 0.9f]."""
    return clamp_f32(value, CUSTOM_BLOCK_FRICTION_RANGE[0], CUSTOM_BLOCK_FRICTION_RANGE[1])


def drag_tick(
    vx: float,
    vz: float,
    *,
    on_ground: bool,
    block_friction: float = 0.6,
    is_soul_sand: bool = False,
    air_drag_modifier: Optional[float] = None,
) -> Tuple[float, float]:
    """DragSystem (0x6e43630): air 0.91f, ground friction*0.91f, FLT_EPSILON zero-snap."""
    x, z = f32(vx), f32(vz)
    if on_ground:
        fric = f32(block_friction)
        if is_soul_sand:
            fric = f32(fric * SOUL_SAND_FRICTION_MULT)
        drag = f32(fric * AIR_DRAG)
    elif air_drag_modifier is not None:
        loss = f32(AIR_DRAG_COMPLEMENT * f32(air_drag_modifier))
        if loss < 0.0:
            loss = f32(0.0)
        drag = f32(f32(1.0) - loss)
    else:
        drag = AIR_DRAG

    nx = f32(x * drag)
    nz = f32(z * drag)
    if abs(nx) <= FLT_EPSILON_SNAP:
        nx = f32(0.0)
    if abs(nz) <= FLT_EPSILON_SNAP:
        nz = f32(0.0)
    return (nx, nz)


def accel_coefficient(
    base_speed: float,
    block_friction: float = 0.6,
    *,
    is_air_default: bool = False,
) -> float:
    """Acceleration cube formula (0x9eada60): base * (0.546000063f / drag)^3."""
    drag = f32(f32(block_friction) * AIR_DRAG)
    if drag == 0.0 or is_air_default:
        drag = BASE_GROUND_DRAG
    factor = f32(BASE_GROUND_DRAG / drag)
    return f32(f32(base_speed) * f32(f32(factor * factor) * factor))


def sprint_speed_multiply(base_speed: float, *, is_sprinting: bool = False) -> float:
    """Sprinting speed boost (0x2ae2642): op 2 with amount 0.3f -> x1.3."""
    base = f32(base_speed)
    if is_sprinting:
        return f32(base * f32(f32(1.0) + SPRINT_SPEED_BOOST_AMOUNT))
    return base


def air_control_speed(*, is_sprinting: bool = False) -> float:
    """Air control table 0xb927f98: 0.026f sprint / 0.02f normal."""
    return AIR_CONTROL_SPRINT if is_sprinting else AIR_CONTROL_NORMAL


# ---- Fall damage / EPF / Honey / Lava ----

def check_fall_damage_reset(fall_distance: float, *, has_slow_falling: bool = False) -> float:
    """Actor::checkFallDamage (0x178fc70): Slow Falling clears fallDistance to 0.0f."""
    if has_slow_falling:
        return f32(0.0)
    return f32(fall_distance)


def epf_damage_multiplier(epf: int) -> float:
    """EPF reduction (0x20f3839): 1.0f + min(epf, 20) * -0.04f (max 80% reduction)."""
    capped = EPF_MAX_CAP if epf >= EPF_MAX_CAP else max(0, int(epf))
    return f32(f32(1.0) + f32(f32(float(capped)) * EPF_STEP))


def honey_block_fall_distance(fall_distance: float) -> float:
    """HoneyBlock fall handler (0x46ef576): fallDistance * 0.5f."""
    return f32(f32(fall_distance) * HONEY_FALL_MULT)


def lava_fall_distance(fall_distance: float) -> float:
    """LavaResetFallDistanceSystem (0x0b343540): fallDistance * 0.5f."""
    return f32(f32(fall_distance) * LAVA_FALL_MULT)


def levitate_step(vy: float, amplifier: int) -> float:
    """LevitateSystem (0x6e56390): vy = vy * 0.8f + (amp + 1) * 0.01f.

    Algebraically equivalent to vy + (0.05f * (amp + 1) - vy) * 0.2f.
    """
    return f32(
        f32(f32(vy) * LEVITATE_DRAG)
        + f32(f32(float(int(amplifier) + 1)) * LEVITATE_AMP_STEP)
    )


def sneak_speed_multiplier(swift_sneak_level: int = 0, *, has_sneak_flag: bool = True) -> float:
    """SneakingSystem (0x69c6e90): min(0.3f + 0.15f * SwiftSneak, 1.0f)."""
    mult = SNEAK_BASE_MULT
    if has_sneak_flag and swift_sneak_level > 0:
        mult = f32(f32(f32(float(swift_sneak_level)) * SWIFT_SNEAK_STEP) + SNEAK_BASE_MULT)
    return clamp_f32(mult, 0.0, 1.0)


def item_use_slowdown_multiplier(
    override_mult: Optional[float] = None,
    *,
    has_component: bool = False,
    component_active: bool = False,
) -> float:
    """ItemUseSlowdownSystem (0xb329460): default 0.35f (NOT Java 0.2f)."""
    if has_component:
        if component_active and override_mult is not None:
            return f32(override_mult)
        return f32(1.0)
    return ITEM_USE_DEFAULT_MULT


def calculate_fall_damage(
    fall_distance: float,
    *,
    jump_boost_amplifier: Optional[int] = None,
    fallback_scale: float = 1.0,
    multiplier: float = 1.0,
) -> float:
    """Mob::calculateFallDamage (0x28cfa10, vtable+0x2d0).

    ceil(((fallDistance + (-3.0f) - jumpBoost) * fallbackScale) * multiplier)
    """
    jump_boost = f32(float(jump_boost_amplifier + 1)) if jump_boost_amplifier is not None else f32(0.0)
    raw = f32(f32(f32(f32(fall_distance) + f32(-SAFE_FALL_DISTANCE)) - jump_boost) * f32(fallback_scale))
    return f32(math.ceil(f32(raw * f32(multiplier))))


def on_fall_on_block(fall_distance: float, block_name: str) -> Tuple[float, float]:
    """Landing block onFallOn handlers returning (effective_fall_distance, damage_multiplier)."""
    fd = f32(fall_distance)
    if block_name == "hay_block":
        return (f32(fd * HAY_FALL_MULT), f32(1.0))
    if block_name == "honey_block":
        return (f32(fd * HONEY_FALL_MULT), f32(1.0))
    if block_name == "bed":
        return (f32(fd * BED_FALL_MULT), f32(1.0))
    if block_name == "slime":
        return (SLIME_FALL_MULT, f32(1.0))
    if block_name == "pointed_dripstone":
        return (f32(fd + DRIPSTONE_FALL_ADD), DRIPSTONE_DAMAGE_MULT)
    if block_name == "block_0x77":
        return (f32(0.0), f32(1.0))
    return (fd, f32(1.0))


def elytra_flight_event_due(current_tick: int, flight_start_tick: int, *, suppressed: bool = False) -> bool:
    """ElytraFlightTimeTicksComponent (0x6fa7870): (tick - start) % 20 == 0."""
    if suppressed:
        return False
    return (int(current_tick) - int(flight_start_tick)) % ELYTRA_EVENT_INTERVAL_TICKS == 0


def liquid_depth_drop_off(fluid_type: str, *, is_ultra_warm: bool = False) -> int:
    """LiquidBlock horizontal depth drop-off (0x9aa0371..0x9aa03a1)."""
    if fluid_type == "lava":
        return 2 - (1 if is_ultra_warm else 0)
    if fluid_type == "water":
        return 1
    raise ValueError(f"Unknown fluid_type: {fluid_type!r}")


def liquid_tick_delay(fluid_type: str, *, is_ultra_warm: bool = False) -> int:
    """LiquidBlock dynamic tick delay (0x9aa03c5..0x9aa0403)."""
    if fluid_type == "water":
        return LIQUID_DELAY_WATER
    if fluid_type == "lava":
        return LIQUID_DELAY_LAVA_NETHER if is_ultra_warm else LIQUID_DELAY_LAVA_OVERWORLD
    return 0


# ---- Elytra & FireworkRocket ----

@dataclass
class GlideState:
    vx: float
    vy: float
    vz: float
    fall_distance: float


def glide_move_step(
    vx: float,
    vy: float,
    vz: float,
    pitch_deg: float,
    yaw_deg: float,
    fall_distance: float,
    *,
    has_slow_falling: bool = False,
    boosted: bool = False,
) -> GlideState:
    """GlideMoveSystem (0x9ec7ae0) exact instruction-by-instruction reimplementation."""
    x, y, z = f32(vx), f32(vy), f32(vz)
    fd = f32(fall_distance)

    # 1. Slow-descent fall distance reset
    if y > GLIDE_SLOW_DESCENT_VY:
        fd = GLIDE_RESET_FALL_DIST

    # 2. Look vector via 65,536-entry sine LUT
    pitch_rad = f32(f32(pitch_deg) * DEG_TO_RAD)
    yaw_rad = f32(f32(yaw_deg) * DEG_TO_RAD)
    cos_pitch = lut_cos(pitch_rad)
    look_x = f32(f32(-cos_pitch) * lut_sin(yaw_rad))
    look_y = lut_sin(f32(-pitch_rad))
    look_z = f32(f32(-cos_pitch) * lut_cos(yaw_rad))

    horiz_dir = f32(math.sqrt(f32(f32(look_x * look_x) + f32(look_z * look_z))))
    horiz_speed = f32(math.sqrt(f32(f32(x * x) + f32(z * z))))
    look_len = f32(math.sqrt(f32(f32(look_x * look_x) + f32(look_y * look_y) + f32(look_z * look_z))))
    ratio = f32(look_len / GLIDE_LOOK_DIVISOR)
    if ratio > f32(1.0):
        ratio = f32(1.0)
    cos_pitch_sq = f32(f32(cos_pitch * cos_pitch) * ratio)

    # 3. Gravity with Slow Falling check
    g = SLOW_FALLING_GRAVITY if has_slow_falling else MOB_GRAVITY
    y = f32(y - f32(g * f32(f32(GLIDE_COS_PITCH_GRAV * cos_pitch_sq) - f32(1.0))))

    # 4. Lift / downward-to-forward transfer
    if horiz_dir > 0.0 and y < 0.0:
        lift = f32(f32(y * GLIDE_LIFT_MULT) * cos_pitch_sq)
        y = f32(y + lift)
        x = f32(x + f32(f32(look_x * lift) / horiz_dir))
        z = f32(z + f32(f32(look_z * lift) / horiz_dir))

    # 5. Upward pitch speed-to-altitude transfer (pitch < 0 = looking up)
    if pitch_rad < 0.0 and horiz_dir > 0.0:
        d = f32(f32(horiz_speed * lut_sin(pitch_rad)) * GLIDE_CLIMB_FACTOR)
        y = f32(y + f32(d * GLIDE_CLIMB_VY_SCALE))
        x = f32(x - f32(f32(look_x * d) / horiz_dir))
        z = f32(z - f32(f32(look_z * d) / horiz_dir))

    # 6. Steering alignment
    if horiz_dir > 0.0:
        target_x = f32(f32(look_x / horiz_dir) * horiz_speed)
        target_z = f32(f32(look_z / horiz_dir) * horiz_speed)
        x = f32(x + f32(f32(target_x - x) * GLIDE_STEER_LERP))
        z = f32(z + f32(f32(target_z - z) * GLIDE_STEER_LERP))

    # 7. FireworkRocket boost
    if boosted:
        x = f32(x + f32(f32(look_x * GLIDE_FIREWORK_ADD) + f32(f32(f32(look_x * GLIDE_FIREWORK_TARGET) - x) * GLIDE_FIREWORK_LERP)))
        y = f32(y + f32(f32(look_y * GLIDE_FIREWORK_ADD) + f32(f32(f32(look_y * GLIDE_FIREWORK_TARGET) - y) * GLIDE_FIREWORK_LERP)))
        z = f32(z + f32(f32(look_z * GLIDE_FIREWORK_ADD) + f32(f32(f32(look_z * GLIDE_FIREWORK_TARGET) - z) * GLIDE_FIREWORK_LERP)))

    # 8. Final glide drag (0.99f XZ / 0.98f Y)
    x = f32(x * GLIDE_DRAG_XZ)
    y = f32(y * GLIDE_DRAG_Y)
    z = f32(z * GLIDE_DRAG_XZ)

    return GlideState(x, y, z, fd)


def glide_input_boost(
    vy: float,
    tick_count: int,
    *,
    has_state_flag: bool = True,
    jump_pressed: bool = True,
    glide_flag: bool = True,
) -> float:
    """GlideInputSystem (0x9eabdc0): adds +0.1f to vy once counter >= 11 ticks."""
    y = f32(vy)
    if has_state_flag and jump_pressed and glide_flag and tick_count >= GLIDE_INPUT_MIN_TICKS:
        return f32(y + GLIDE_INPUT_VY_ADD)
    return y


def firework_duration_range(flight_power: Optional[int]) -> Tuple[int, int]:
    """FireworksRocketActor::init (0x4697d60) lifetime range (inclusive ticks)."""
    base = 10 if flight_power is None else (10 + 10 * int(flight_power))
    return (base, base + 5 + 6)


def firework_duration(flight_power: Optional[int], rand6: int, rand7: int) -> int:
    """Compute exact firework lifetime given random draws in [0, 5] and [0, 6]."""
    base = 10 if flight_power is None else (10 + 10 * int(flight_power))
    if not (0 <= rand6 < 6):
        raise ValueError(f"rand6 must be in 0..5, got {rand6}")
    if not (0 <= rand7 < 7):
        raise ValueError(f"rand7 must be in 0..6, got {rand7}")
    return base + rand6 + rand7


# ---- Swimming state machine & control ----

def swim_trigger_update(
    *,
    is_swimming: bool,
    on_ground: bool,
    submerged: bool,
    block_is_water: bool,
    look_x: float,
    look_y: float,
    look_z: float,
    move_x: float,
    move_z: float,
    can_start_flag: bool = True,
    inhibit_start_flag: bool = False,
    stop_flag: bool = False,
    head_condition: bool = False,
) -> bool:
    """SwimTriggerSystem (0x071354a0): returns next swimming state."""
    lx, ly, lz = f32(look_x), f32(look_y), f32(look_z)
    mx, mz = f32(move_x), f32(move_z)

    if not is_swimming:
        if not on_ground and can_start_flag and not inhibit_start_flag:
            if (not submerged and block_is_water) or ly < SWIM_START_LOOK_Y:
                return True
        return False

    move_len = f32(math.sqrt(f32(f32(mx * mx) + f32(mz * mz))))
    if move_len < SWIM_STOP_MOVE_LEN or stop_flag:
        return False
    if head_condition:
        horiz_sq = clamp_f32(f32(f32(lx * lx) + f32(lz * lz)), -1.0, 1.0)
        angle_deg = f32(f32(math.acos(horiz_sq)) * RAD_TO_DEG)
        if angle_deg > SWIM_STOP_PITCH_DEG and ly > 0.0:
            return False
    return True


def swim_control_step(
    vy: float,
    pitch_deg: float,
    *,
    flag_override: bool = False,
    surface_flag: bool = False,
    flag_rdx20: int = 0,
    jump_held: bool = False,
) -> float:
    """SwimControlSystem (0x07134f10)."""
    y = f32(vy)
    look_y = lut_sin(f32(f32(pitch_deg) * NEG_DEG_TO_RAD))
    if flag_override:
        lerp = SWIM_CTRL_LERP_OVERRIDE
    else:
        lerp = SWIM_CTRL_LERP_DIVE if look_y < SWIM_CTRL_LOOK_Y_THRESH else SWIM_CTRL_LERP_NORMAL

    if look_y > 0.0 and not surface_flag:
        if (not flag_override) or (flag_rdx20 == 1 and not jump_held):
            return f32(0.0)

    return f32(y + f32(f32(look_y - y) * lerp))


def current_swim_amount_step(curr: float, *, is_swimming_or_crawling: bool) -> Tuple[float, float]:
    """CurrentSwimAmountSystem (0x070dca60): returns (new_curr, prev)."""
    prev = f32(curr)
    if is_swimming_or_crawling:
        nxt = f32(prev + SWIM_AMOUNT_STEP)
        if nxt > f32(1.0):
            nxt = f32(1.0)
    else:
        nxt = f32(prev - SWIM_AMOUNT_STEP)
        if nxt < f32(0.0):
            nxt = f32(0.0)
    return (nxt, prev)


# ---- Water drag, Depth Strider, Dolphin boost ----

def water_drag_step(
    vx: float,
    vy: float,
    vz: float,
    *,
    on_ground: bool,
    depth_strider_level: int = 0,
    is_sprinting: bool = False,
    water_movement_drag: Optional[float] = None,
    swim_speed_multiplier: float = 1.0,
    max_level: int = 3,
) -> Tuple[float, float, float]:
    """Water drag & Depth Strider (0x06e39f00). Vertical drag is ALWAYS 0.8f."""
    if is_sprinting:
        base_drag = WATER_DRAG_SPRINT
    elif water_movement_drag is not None:
        base_drag = f32(water_movement_drag)
    else:
        base_drag = WATER_DRAG_DEFAULT

    max_lv = f32(float(max_level))
    ds = clamp_f32(float(depth_strider_level), 0.0, max_lv)
    if not on_ground:
        ds = f32(ds * f32(0.5))

    if max_lv > 0.0:
        drag = f32(base_drag + f32(f32(BASE_GROUND_DRAG - base_drag) * f32(ds / max_lv)))
    else:
        drag = base_drag

    if f32(swim_speed_multiplier) > f32(1.0):
        drag = base_drag

    return (
        f32(f32(vx) * drag),
        f32(f32(vy) * WATER_DRAG_VERTICAL),
        f32(f32(vz) * drag),
    )


def water_travel_slowdown(
    slow_down: float,
    land_slow_down: float,
    *,
    on_ground: bool,
    depth_strider_level: int = 0,
    swim_speed_multiplier: float = 1.0,
    max_level: int = 3,
) -> float:
    """WaterTravelSystem (0x070fe5d0) mSlowDown modification with Depth Strider."""
    sd = f32(slow_down)
    max_lv = f32(float(max_level))
    ds = clamp_f32(float(depth_strider_level), 0.0, max_lv)
    if f32(swim_speed_multiplier) > f32(1.0):
        ratio = f32(ds / max_lv) if max_lv > 0.0 else f32(0.0)
        boost = f32(f32(swim_speed_multiplier) * f32(f32(ratio * WATER_TRAVEL_DS_SCALE) + WATER_TRAVEL_DS_BASE))
        return f32(sd * boost)
    if ds > 0.0 and max_lv > 0.0:
        eff = ds if on_ground else f32(ds * f32(0.5))
        return f32(sd + f32(f32(f32(f32(land_slow_down) - sd) * eff) / max_lv))
    return sd


def dolphin_boost_multiplier(*, is_swimming: bool, has_dolphin_nearby: bool) -> float:
    """DolphinBoostSystem::swimSpeedModifier (0x02f978b0): 2.0f vs 1.0f."""
    if is_swimming and has_dolphin_nearby:
        return DOLPHIN_SPEED_MULT
    return f32(1.0)


# ---- Fluid flow push & LiquidBlock::getFlow ----

def fluid_flow_push(
    flow_x: float,
    flow_y: float,
    flow_z: float,
    fluid_type: str,
) -> Tuple[float, float, float]:
    """Flow push application (0x0b32e070): water 0.014f, lava 0.0035f (flat, no dimension branch)."""
    if fluid_type == "water":
        weight = FLOW_PUSH_WATER
    elif fluid_type == "lava":
        weight = FLOW_PUSH_LAVA
    else:
        raise ValueError(f"Unknown fluid_type: {fluid_type!r}")

    fx, fy, fz = f32(flow_x), f32(flow_y), f32(flow_z)
    length = f32(math.sqrt(f32(f32(fx * fx) + f32(fy * fy) + f32(fz * fz))))
    if length < FLOW_ZERO_EPS:
        return (0.0, 0.0, 0.0)
    return (
        f32(f32(fx / length) * weight),
        f32(f32(fy / length) * weight),
        f32(f32(fz / length) * weight),
    )


@dataclass
class NeighborSample:
    dx: int
    dz: int
    same_liquid_depth: int = -1       # -1 if not same liquid
    face_allows_flow: bool = True
    is_solid: bool = False
    lower_same_liquid_depth: int = -1 # -1 if not same liquid at (nx, ny-1, nz)


def liquid_get_flow(
    raw_self_depth: int,
    neighbors: Sequence[NeighborSample],
    *,
    falling_solid_adjacent: bool = False,
) -> Tuple[float, float, float]:
    """LiquidBlock::getFlow (0x09aa2d10)."""
    self_depth = 0 if raw_self_depth >= 8 else raw_self_depth
    fx, fy, fz = f32(0.0), f32(0.0), f32(0.0)

    for nb in neighbors:
        if nb.same_liquid_depth >= 0 and nb.face_allows_flow:
            nb_d = 0 if nb.same_liquid_depth >= 8 else nb.same_liquid_depth
            diff = f32(float(nb_d - self_depth))
            fx = f32(fx + f32(float(nb.dx) * diff))
            fz = f32(fz + f32(float(nb.dz) * diff))
        elif not nb.is_solid and nb.lower_same_liquid_depth >= 0:
            low_d = 0 if nb.lower_same_liquid_depth >= 8 else nb.lower_same_liquid_depth
            diff = f32(float(low_d - self_depth + 8))
            fx = f32(fx + f32(float(nb.dx) * diff))
            fz = f32(fz + f32(float(nb.dz) * diff))

    if raw_self_depth >= 8 and falling_solid_adjacent:
        length = f32(math.sqrt(f32(f32(fx * fx) + f32(fy * fy) + f32(fz * fz))))
        if length < FLOW_ZERO_EPS:
            fx, fy, fz = f32(0.0), f32(0.0), f32(0.0)
        else:
            fx, fy, fz = f32(fx / length), f32(fy / length), f32(fz / length)
        fy = f32(fy + FLOW_FALLING_Y)

    length = f32(math.sqrt(f32(f32(fx * fx) + f32(fy * fy) + f32(fz * fz))))
    if length < FLOW_ZERO_EPS:
        return (0.0, 0.0, 0.0)
    return (f32(fx / length), f32(fy / length), f32(fz / length))


# ---- Bubble columns ----

def bubble_column_step(
    vy: float,
    fall_distance: float,
    *,
    is_magma: bool,
    is_submerged: bool,
) -> Tuple[float, float]:
    """Bubble columns (0x02f7f310 / 0x02f7f420 / 0x02f9d7d0).

    Returns (new_vy, new_fall_distance=0.0f).
    """
    y = f32(vy)
    if not is_magma:  # Soul Sand (dragDown == 0)
        if not is_submerged:  # surface (0)
            y = f32(y + BUBBLE_SOUL_SURFACE_ADD)
            if y > BUBBLE_SOUL_SURFACE_CAP:
                y = BUBBLE_SOUL_SURFACE_CAP
        else:  # submerged (1)
            y = f32(y + BUBBLE_SOUL_SUBMERGED_ADD)
            if y > BUBBLE_SOUL_SUBMERGED_CAP:
                y = BUBBLE_SOUL_SUBMERGED_CAP
    else:  # Magma Block (dragDown == 1)
        y = f32(y - BUBBLE_MAGMA_DEC)
        cap = BUBBLE_MAGMA_SUBMERGED_CAP if is_submerged else BUBBLE_MAGMA_SURFACE_CAP
        if y < cap:
            y = cap

    return (y, f32(0.0))


# ---- Air supply / Respiration / Drowning ----

def respiration_air_loss_probability(respiration_level: int) -> float:
    """BreathableSystem (0x0a078960): probability 1 / (level + 1) per tick."""
    lvl = max(0, int(respiration_level))
    return 1.0 / (lvl + 1)


@dataclass
class BreathOutcome:
    air_supply: int
    drowning_damage: float
    bubbled_event: bool


def breathable_tick(
    air_supply: int,
    *,
    submerged: bool,
    has_water_breathing: bool = False,
    has_conduit_power: bool = False,
    respiration_level: int = 0,
    rng_sample: int = 0,
    suffocate_time: int = -20,
    max_air_supply: int = 300,
    inhale_time: float = 0.0,
    inhale_gain: int = 0,
    is_invulnerable: bool = False,
    generates_bubbles: bool = True,
) -> BreathOutcome:
    """BreathableSystem (0x0a078960) air decrement, recovery, and drowning tick."""
    air = int(air_supply)

    if not submerged or has_water_breathing or has_conduit_power:
        if air < max_air_supply:
            if f32(inhale_time) > 0.0:
                air = min(max_air_supply, max(0, air + int(inhale_gain)))
            else:
                air = int(max_air_supply)
        return BreathOutcome(air, 0.0, False)

    lvl = max(0, int(respiration_level))
    if not (0 <= rng_sample <= lvl):
        raise ValueError(f"rng_sample must be in 0..{lvl}, got {rng_sample}")

    if rng_sample == 0:
        air -= 1

    dmg = 0.0
    if air <= suffocate_time and not is_invulnerable:
        dmg = DROWNING_DAMAGE
        air = 0

    return BreathOutcome(air, dmg, generates_bubbles)


# ---- Riptide launch velocity ----

@dataclass
class RiptideLaunch:
    dv_x: float
    dv_y: float
    dv_z: float
    spin_timer: int
    actor_flag_bit: int


def riptide_launch_velocity(
    yaw_deg: float,
    pitch_deg: float,
    riptide_level: int,
    *,
    flag_cl: bool = False,
    flag_al: bool = False,
) -> RiptideLaunch:
    """StartSpinAttackActionSystem (0x0713ba80).

    Look vector uses MCBE facing (-cos(pitch)*sin(yaw), -sin(pitch), cos(pitch)*cos(yaw)).
    """
    yaw_rad = f32(f32(yaw_deg) * DEG_TO_RAD)
    pitch_rad = f32(f32(pitch_deg) * DEG_TO_RAD)
    cos_p = lut_cos(pitch_rad)
    lx = f32(f32(-cos_p) * lut_sin(yaw_rad))
    ly = f32(-lut_sin(pitch_rad))
    lz = f32(cos_p * lut_cos(yaw_rad))

    length = f32(math.sqrt(f32(f32(lx * lx) + f32(ly * ly) + f32(lz * lz))))
    if length < FLOW_ZERO_EPS:
        dx, dy, dz = f32(0.0), f32(0.0), f32(0.0)
    else:
        dx, dy, dz = f32(lx / length), f32(ly / length), f32(lz / length)

    r = f32(RIPTIDE_OUTER_SCALE * f32(RIPTIDE_INNER_SCALE * f32(f32(float(riptide_level)) + f32(1.0))))
    dv_x = f32(dx * r)
    dv_y = f32(dy * r)
    dv_z = f32(dz * r)

    if flag_cl:
        if not flag_al:
            dv_y = f32(dv_y + RIPTIDE_DRY_VY_ADD)
        else:
            dv_y = f32(f32(dv_y / RIPTIDE_WET_DIV) * RIPTIDE_WET_MULT)

    return RiptideLaunch(dv_x, dv_y, dv_z, spin_timer=0, actor_flag_bit=RIPTIDE_ACTOR_FLAG_BIT)


# ---- BDS 1.26.71.1 causal-chain additions (bds-1-26-71-causal-chains-physics.md) ----

def soul_speed_modifier(level: int) -> Tuple[float, int, int]:
    """Soul Speed attribute modifier (0x28d3f42..0x28d3fbf): (amount, op=0 Addition, operand=2 Current)."""
    if level <= 0:
        return (f32(0.0), SOUL_SPEED_OP, SOUL_SPEED_OPERAND)
    amount = f32(SOUL_SPEED_BASE_ADD * f32(f32(1.0) + f32(SOUL_SPEED_PER_LEVEL_FACTOR * f32(float(level)))))
    return (amount, SOUL_SPEED_OP, SOUL_SPEED_OPERAND)


def stuck_in_block_multiplier(block_name: str, *, has_weaving: bool = False) -> Tuple[float, float, float]:
    """BlockMovementSlowdownMultiplierSystem per-block Vec3 multipliers."""
    if block_name == "web":
        return STUCK_WEAVING_WEB_MULT if has_weaving else STUCK_WEB_MULT
    if block_name == "powder_snow":
        return STUCK_POWDER_SNOW_MULT
    if block_name == "sweet_berry_bush":
        return STUCK_BERRY_BUSH_MULT
    return (f32(1.0), f32(1.0), f32(1.0))


def lava_drag_step(
    vx: float,
    vy: float,
    vz: float,
    *,
    has_lava_walk_nav: bool = False,
) -> Tuple[float, float, float]:
    """Lava drag (0x6e3ba70..0x6e3bb05): 0.5f on all 3 axes unless nav.flags & 0x80."""
    if has_lava_walk_nav:
        return (f32(vx), f32(vy), f32(vz))
    return (
        f32(f32(vx) * LAVA_DRAG_FACTOR),
        f32(f32(vy) * LAVA_DRAG_FACTOR),
        f32(f32(vz) * LAVA_DRAG_FACTOR),
    )


def mining_speed(
    base_speed: float,
    *,
    haste_amp: Optional[int] = None,
    conduit_amp: Optional[int] = None,
    fatigue_amp: Optional[int] = None,
    is_riding: bool = False,
    on_ground: bool = True,
    has_ground_bypass: bool = False,
    is_underwater: bool = False,
    has_aqua_affinity: bool = False,
) -> float:
    """Block destroy speed (0x29f7d70..0x29f80a9) with Aqua Affinity (8) context (0x174a190)."""
    speed = f32(base_speed)
    eff = 0
    if haste_amp is not None and haste_amp >= 0:
        eff = haste_amp + 1
    if conduit_amp is not None and conduit_amp >= 0:
        eff = max(eff, conduit_amp + 1)
    if eff > 0:
        speed = f32(speed * f32(f32(1.0) + f32(f32(0.2) * f32(float(eff)))))
    if fatigue_amp is not None and fatigue_amp >= 0:
        speed = f32(float(speed) * math.pow(MINING_FATIGUE_BASE, float(fatigue_amp + 1)))
    if is_riding or (not on_ground and not has_ground_bypass):
        speed = f32(speed / MINING_SPEED_PENALTY_DIV)
    if is_underwater and not has_aqua_affinity:
        speed = f32(speed / MINING_SPEED_PENALTY_DIV)
    return speed


def elytra_wall_crash_damage(old_horiz_speed: float, new_horiz_speed: float) -> Tuple[float, Optional[int]]:
    """GlidingCollisionDamageCalculateSystem (0x9eac210) + HurtSystem (0x9ecbc50)."""
    dmg = f32(f32(f32(f32(old_horiz_speed) - f32(new_horiz_speed)) * GLIDE_CRASH_SCALE) - GLIDE_CRASH_OFFSET)
    if dmg <= 0.0:
        return (f32(0.0), None)
    cause = GLIDE_CRASH_CAUSE_HIGH if dmg > GLIDE_CRASH_CAUSE_THRESHOLD else GLIDE_CRASH_CAUSE_LOW
    return (dmg, cause)
