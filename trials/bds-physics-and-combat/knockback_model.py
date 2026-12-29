"""Exact `rebuilt` Python reimplementation of Windows BDS 1.26.71.1
knockback, projectile, explosion, and combat math.

Target binary: bedrock_server.exe 1.26.71.1
SHA-256: B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0
Paired static notes:
  - native-notes/bds-1-26-71-knockback-and-combat.md
  - native-notes/bds-1-26-71-physics-combat-gaps.md
Status: rebuilt (in-game observation pending)
"""

from __future__ import annotations

import math
import struct
from dataclasses import dataclass, field
from typing import Optional, Tuple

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


# Verified RIP-relative float32 constants (BDS 1.26.71.1)
ATTACKER_SLOWDOWN = f32(0.6)          # 0xb88f124
EXTRA_MULT_PER_POINT = f32(0.1)       # 0xb8a9ee8
ONE_F = f32(1.0)                      # 0xb6c1090
ZERO_VEC_EPS = f32(0.0001)            # 0xb7f98d0 (9.99999975e-05f)
VERTICAL_KNOCKBACK_MULT = f32(1.2)    # 0xb7f97f4
HALF_F = f32(0.5)                     # 0xb78ff70
DEFAULT_POWER = f32(0.4)              # 0xb8ab818
DEFAULT_EXTRA_V = f32(0.1)            # 0xb950cf0[1]
HORIZ_CLAMP_NEG = f32(-128.0)         # 0xb950cd0
HORIZ_CLAMP_POS = f32(128.0)          # 0xb7ab100
KNOCKBACK_ENCHANT_MULT = f32(1.15)    # 0xb8f6ff4 (0x3f933333)
SPRINT_KNOCKBACK_BONUS = f32(1.0)     # 0xb6c1090
PUNCH_KNOCKBACK_MULT = f32(1.6)       # 0xb950b04 (0x3fcccccd)
PROJECTILE_PUSH_HORIZ = f32(0.6)      # 0xb88f124
PROJECTILE_PUSH_VERT = f32(0.1)       # 0x3dcccccd
DIFFICULTY_RAND_SCALE = f32(0.11)     # 0xb925b90
GAUSSIAN_RAND_SCALE = f32(0.25)       # 0xb7f98d4
POWER_ENCHANT_STEP = f32(0.25)        # 0xb923610
POWER_ENCHANT_BASE = f32(1.25)        # 0xb923610
IMPALING_PER_LEVEL = f32(2.5)         # 0xb7f97e4
CRIT_ARROW_BASE_ADD = f32(2.0)        # 0xb790358
EXPLOSION_DAMAGE_MULT = f32(7.0)      # 0xb88f180
INVULN_DURATION_TICKS = 10            # 0xa (0.5 s at 20 TPS)
LAST_HURT_DELTA_EPS = f32(1e-5)       # 0xb950cc0 (-9.99999975e-06f)
CRIT_DAMAGE_MULT = f32(1.5)           # 0xb7f9858 (0x3fc00000)
CRIT_EVENT_ID = 0x239
MACE_SMASH_FALL_THRESHOLD = f32(1.5)  # 0xb7f9858
MACE_DAMAGE_EVENT_18 = f32(18.0)      # 0xb8bc850
MACE_DAMAGE_EVENT_100 = f32(100.0)    # 0xb7f22c0
WIND_CHARGE_ENTITY_TYPE = 0x13F       # 319
TNT_ENTITY_TYPE = 0x41                # 65

# ProjectileComponent C++ schema defaults (0x21aab20..0x21ab22e)
PROJECTILE_DEFAULT_POWER = f32(1.3)           # 0xb925ae0 (0x3fa66666)
PROJECTILE_DEFAULT_GRAVITY = f32(0.05)        # 0xb7fb470 (0x3d4ccccd)
PROJECTILE_DEFAULT_SPLASH_RANGE = f32(4.0)    # 0xb7eebb0 (0x40800000)
PROJECTILE_DEFAULT_INERTIA = f32(0.99)        # 0xb925ae4 (0x3f7d70a4)
PROJECTILE_DEFAULT_LIQUID_INERTIA = f32(0.6)  # 0xb88f124 (0x3f19999a)

# Vanilla shipped projectile JSON parameters (latest effective pack in BDS 1.26.71.1)
VANILLA_PROJECTILE_PARAMS: dict[str, dict[str, float | int | bool | None]] = {
    "snowball": {"gravity": f32(0.03), "power": f32(1.5), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "damage": 3},
    "egg": {"gravity": f32(0.03), "power": f32(1.5), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "damage": 0},
    "wind_charge_projectile": {
        "gravity": f32(0.0), "power": f32(1.5), "inertia": f32(1.0), "liquid_inertia": f32(1.0),
        "damage": 1, "explode_power": f32(1.2), "knockback_scaling": f32(1.22), "negates_fall_damage": True,
    },
    "breeze_wind_charge_projectile": {
        "gravity": f32(0.0), "power": f32(0.7), "inertia": f32(1.0), "liquid_inertia": f32(1.0),
        "damage": 1, "explode_power": f32(3.0), "knockback_scaling": f32(0.6), "negates_fall_damage": False,
    },
    "thrown_trident": {"gravity": f32(0.1), "power": f32(4.0), "inertia": f32(0.99), "liquid_inertia": f32(0.99), "damage": 8},
    "fishing_hook": {"gravity": f32(0.05), "power": f32(1.3), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "damage": 0},
    "arrow": {"gravity": f32(0.05), "power": f32(1.1), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "damage": 0},
    "splash_potion": {"gravity": f32(0.05), "power": f32(0.5), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "angle_offset": f32(-20.0)},
    "lingering_potion": {"gravity": f32(0.05), "power": f32(0.5), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "angle_offset": f32(-20.0)},
    "xp_bottle": {"gravity": f32(0.05), "power": f32(0.5), "inertia": f32(0.99), "liquid_inertia": f32(0.6), "angle_offset": f32(-20.0)},
    "ender_pearl": {"gravity": f32(0.025), "power": f32(1.5), "inertia": f32(1.0), "liquid_inertia": f32(1.0), "damage": 0},
    "llama_spit": {"gravity": f32(0.06), "power": f32(1.5), "inertia": f32(1.0), "liquid_inertia": f32(0.6), "damage": 1},
}

# FishingHook tick & pullInEntity constants (0x28b2e90, 0x28b0e40..0x28b106e)
FISHING_HOOK_GROUND_DAMP = f32(0.5)           # 0xb78ff70
FISHING_HOOK_AIR_DAMP = f32(0.92)             # 0xb950b64
FISHING_HOOK_PULL_SCALE = f32(0.1)            # 0xb8a9ee8
FISHING_HOOK_PULL_Y_OFFSET = f32(1.0)         # 0xb6c1090
FISHING_HOOK_PULL_LIFT_SCALE = f32(0.08)      # 0xb8b95d0

# Explosion::getSeenPercent (0x1ba78f0)
EXPLOSION_CLIP_MAX_DIST = 200                 # 0xc8

# Player::isBlocking (0x17476f0)
SHIELD_RAISE_DELAY_TICKS = 5                  # cmp eax, 5; setge al

# Enchantment IDs
ENCHANT_KNOCKBACK = 0x0C  # 12
ENCHANT_POWER = 0x13      # 19
ENCHANT_PUNCH = 0x14      # 20
ENCHANT_FLAME = 0x15      # 21

# Damage causes
CAUSE_NONE = 0x00
CAUSE_CUSTOM = 0x01
CAUSE_ENTITY_ATTACK = 0x02
CAUSE_PROJECTILE = 0x03
CAUSE_FALL = 0x05
CAUSE_BLOCK_EXPLOSION = 0x0A
CAUSE_ENTITY_EXPLOSION = 0x0B
CAUSE_VOID_OR_BYPASS = 0x0D  # 13
CAUSE_STALAGMITE = 0x1D      # 29
CAUSE_MAGIC_OR_BYPASS_EPF = 0x1F  # 31

# BDS 1.26.71.1 causal-chain constants (bds-1-26-71-causal-chains-combat.md)
ARMOR_BYPASS_MASK = 0x8821F291
HELMET_REDUCTION_MASK = 0x100A0000
HELMET_REDUCTION_MULT = f32(0.75)
RESISTANCE_BYPASS_CAUSES = frozenset({0, 12, 13, 16})
RESISTANCE_STEP = f32(-0.2)           # 0xb7fb468
EPF_STOP_THRESHOLD = 26               # 0x1a
EPF_MAX_CAP = 20                      # 0x14
EPF_STEP = f32(-0.04)                 # 0xb9235d8
SHIELD_BLOCKABLE_CAUSE_MASK = 0x840C0C
SHIELD_CUSTOM_ID = 0x236C
SHIELD_DISABLE_TICKS = 100            # ShieldItem vt+0x338 (0x193f300): mov eax, 0x64
SHIELD_RECOIL_POWER = f32(0.6)        # 0xb950d20
SHIELD_DURABILITY = 336               # 0x150
SHIELD_MAX_USE_TICKS = 72000          # 0x11940
ENCHANT_BREACH = 0x28                 # 40
EFFECT_RESISTANCE = 0x0B              # 11

# extra_knockback_approach enum
EXTRA_REAPPLY_DEFAULT = 0
EXTRA_MULTIPLY_REDUCED = 1

# 65,536-entry float32 sine LUT matching BSS 0xdf77e40
LUT_RAD_TO_IDX = f32(10430.3779)      # 0xb7f97ec = 65536 / (2*pi)
LUT_COS_OFFSET = 16384                # 0xb7f9804 = 65536 / 4
DEG_TO_RAD = f32(0.0174532924)        # 0xb7f9798 = pi / 180
RAD_TO_DEG = f32(57.2957764)          # 0xb7f979c = 180 / pi
HIT_DIR_SCALE_POS = f32(1.6)          # 0xb950b04
HIT_DIR_SCALE_NEG = f32(-0.8)         # 0xb9d2914

SIN_LUT: Tuple[float, ...] = tuple(
    f32(math.sin(i * (2.0 * math.pi / 65536.0))) for i in range(65536)
)


def lut_sin(radians: float) -> float:
    """Truncated-index lookup in the 65,536-entry float32 sine table."""
    idx = int(f32(f32(radians) * LUT_RAD_TO_IDX)) & 0xFFFF
    return SIN_LUT[idx]


def lut_cos(radians: float) -> float:
    """Truncated-index cosine lookup (+16384 quarter offset)."""
    idx = (int(f32(f32(radians) * LUT_RAD_TO_IDX)) + LUT_COS_OFFSET) & 0xFFFF
    return SIN_LUT[idx]


@dataclass
class Vec3:
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0

    def __post_init__(self) -> None:
        self.x = f32(self.x)
        self.y = f32(self.y)
        self.z = f32(self.z)

    def as_tuple(self) -> Tuple[float, float, float]:
        return (self.x, self.y, self.z)


@dataclass
class KnockbackParameters:
    """28-byte KnockbackParameters struct (BDS 1.26.71.1)."""

    power_x: float = DEFAULT_POWER
    power_y: float = DEFAULT_POWER
    vertical_velocity_cap: float = DEFAULT_POWER
    slowdown_scale: float = HALF_F
    scale_with_damage: bool = False
    slow_down_attacker: bool = False
    check_legacy_pre_nether_update_knockback: bool = False
    extra_knockback_power: float = 0.0
    extra_knockback_approach: int = EXTRA_REAPPLY_DEFAULT

    def __post_init__(self) -> None:
        self.power_x = f32(self.power_x)
        self.power_y = f32(self.power_y)
        self.vertical_velocity_cap = f32(self.vertical_velocity_cap)
        self.slowdown_scale = f32(self.slowdown_scale)
        self.extra_knockback_power = f32(self.extra_knockback_power)


def default_knockback_parameters() -> KnockbackParameters:
    """Global default preset 0xe089378 (init 0x466da10) and fallback of selectKnockbackParameters."""
    return KnockbackParameters(
        power_x=DEFAULT_POWER,
        power_y=DEFAULT_POWER,
        vertical_velocity_cap=DEFAULT_POWER,
        slowdown_scale=HALF_F,
        scale_with_damage=False,
        slow_down_attacker=False,
        check_legacy_pre_nether_update_knockback=False,
        extra_knockback_power=0.0,
        extra_knockback_approach=EXTRA_REAPPLY_DEFAULT,
    )


@dataclass
class ActorState:
    motion: Vec3 = field(default_factory=Vec3)
    pos: Vec3 = field(default_factory=Vec3)
    yaw_deg: float = 0.0
    knockback_resistance: float = 0.0
    has_pos_component: bool = False  # ECS 0xf95d258f
    has_legacy_ecs: bool = False     # ECS 0xe0f57b82
    is_mob: bool = True              # [actor+0x240] & 2
    events: list[int] = field(default_factory=list)
    invulnerable_time: int = 0
    hurt_time: int = 0
    last_hurt: float = 0.0
    same_tick_projectile_flag: bool = False  # [target+0x391]
    motion_packets_sent: int = 0

    def __post_init__(self) -> None:
        self.yaw_deg = f32(self.yaw_deg)
        self.knockback_resistance = f32(self.knockback_resistance)
        self.last_hurt = f32(self.last_hurt)


def should_receive_knockback(knockback_resistance: float) -> bool:
    """Normal-branch shouldReceiveKnockback (0x465c850): knockback_resistance < 1.0f."""
    return f32(knockback_resistance) < ONE_F


def get_scaled_knockback_force(power: float, knockback_resistance: float) -> float:
    """getScaledKnockbackForce (0x465caa0): power * max(1.0f - resistance, 0.0f)."""
    scale = f32(ONE_F - f32(knockback_resistance))
    if scale < 0.0:
        scale = f32(0.0)
    return f32(f32(power) * scale)


def get_extra_knockback_power(
    knockback_level: int,
    is_sprinting: bool,
    *,
    is_empty_hand: bool = False,
    is_enchanted_book: bool = False,
) -> float:
    """getExtraKnockbackPower (0x465cd40), Player::attack (0x1752ef3), Mob::doHurtTarget (0x28d9a26)."""
    extra = f32(0.0)
    if not is_empty_hand and not is_enchanted_book and knockback_level > 0:
        extra = f32(f32(float(knockback_level)) * KNOCKBACK_ENCHANT_MULT)
    if is_sprinting:
        extra = f32(extra + SPRINT_KNOCKBACK_BONUS)
    return extra


def get_extra_knockback_direction(
    xd: float,
    zd: float,
    source: Optional[ActorState],
    target: ActorState,
) -> Tuple[float, float]:
    """getExtraKnockbackDirection (0x465cbc0)."""
    if source is None:
        return (f32(xd), f32(zd))
    if source.has_pos_component:
        dx = f32(source.pos.x - target.pos.x)
        dz = f32(source.pos.z - target.pos.z)
        length = f32(math.sqrt(f32(f32(dx * dx) + f32(dz * dz))))
        if length < ZERO_VEC_EPS:
            return (f32(0.0), f32(0.0))
        return (f32(dx / length), f32(dz / length))
    yaw_rad = f32(source.yaw_deg * DEG_TO_RAD)
    return (lut_sin(yaw_rad), f32(-lut_cos(yaw_rad)))


def compute_hurt_dir_deg(dx: float, dz: float, victim_yaw_deg: float) -> float:
    """hurtEffects (0x28ce300): atan2(dz, dx) * 57.2957764f - victim.yaw."""
    angle = f32(math.atan2(f32(dz), f32(dx)))
    return f32(f32(angle * RAD_TO_DEG) - f32(victim_yaw_deg))


def compute_hit_direction_vector(yaw_deg: float, invert: bool = False) -> Tuple[float, float]:
    """HitDirection preset helper using 65,536-entry sin LUT and 1.6f / -0.8f scales."""
    scale = HIT_DIR_SCALE_NEG if invert else HIT_DIR_SCALE_POS
    yaw_rad = f32(f32(yaw_deg) * DEG_TO_RAD)
    return (f32(lut_sin(yaw_rad) * scale), f32(-lut_cos(yaw_rad) * scale))


def actor_push(target: ActorState, px: float, py: float, pz: float) -> None:
    """Simplified Actor::push(Vec3) (0x6b14c20) delta accumulation."""
    target.motion.x = f32(target.motion.x + f32(px))
    target.motion.y = f32(target.motion.y + f32(py))
    target.motion.z = f32(target.motion.z + f32(pz))


def mob_knockback(
    target: ActorState,
    source: Optional[ActorState],
    damage: float,
    xd: float,
    zd: float,
    params: KnockbackParameters,
    *,
    legacy_toggle: bool = False,
) -> bool:
    """Mob::knockback (0x28cecc0) normal & legacy paths.

    Mutates `target.motion` (and `source.motion.x/z` if slow_down_attacker).
    Returns True if target knockback executed, False if blocked by resistance.
    """
    dmg = f32(damage)
    xd32 = f32(xd)
    zd32 = f32(zd)

    # 1. Attacker slowdown runs BEFORE target knockback-eligibility check.
    if source is not None and params.slow_down_attacker:
        source.motion.x = f32(source.motion.x * ATTACKER_SLOWDOWN)
        source.motion.z = f32(source.motion.z * ATTACKER_SLOWDOWN)

    # 2. Normal branch: knockback_resistance < 1.0f
    if not should_receive_knockback(target.knockback_resistance):
        return False

    h = f32(params.power_x)
    v = f32(params.power_y)

    # 3. Legacy pre-Nether branch (ECS 0xe0f57b82)
    if params.check_legacy_pre_nether_update_knockback and legacy_toggle and target.has_legacy_ecs:
        px = f32(f32(-xd32 * h) * HALF_F)
        if h == 0.0:
            py = 0.0 if v == 0.0 else math.copysign(math.inf, v)
        else:
            py = f32(v / h)
        pz = f32(f32(-zd32 * h) * HALF_F)
        actor_push(target, px, py, pz)
        return True

    # 4. MultiplyReduced extra knockback (mode == 1)
    if params.extra_knockback_approach == EXTRA_MULTIPLY_REDUCED and params.extra_knockback_power > 0.0:
        mult = f32(ONE_F + f32(EXTRA_MULT_PER_POINT * params.extra_knockback_power))
        h = f32(h * mult)
        v = f32(v * mult)

    # 5. Damage scaling
    if params.scale_with_damage:
        sqrt_dmg = f32(math.sqrt(dmg)) if dmg > 0.0 else f32(0.0)
        mult = sqrt_dmg if sqrt_dmg > ONE_F else ONE_F
        h = f32(h * mult)
        v = f32(v * mult)

    # 6. Knockback resistance attenuation
    h = get_scaled_knockback_force(h, target.knockback_resistance)
    v = get_scaled_knockback_force(v, target.knockback_resistance)

    # 7. Direction normalization & zero-vector fallback (0x28cefdc..0x28cf065)
    length = f32(math.sqrt(f32(f32(xd32 * xd32) + f32(zd32 * zd32))))
    if length < ZERO_VEC_EPS:
        dir_x = f32(-0.0)
        dir_z = f32(-0.0)
    else:
        dir_x = f32(-xd32 / length)
        dir_z = f32(-zd32 / length)

    # 8. Velocity damping, impulse addition, and clamping
    slowdown = clamp_f32(params.slowdown_scale, 0.0, 1.0)
    new_x = f32(f32(target.motion.x * slowdown) + f32(dir_x * h))
    new_y = f32(f32(target.motion.y * slowdown) + f32(v * VERTICAL_KNOCKBACK_MULT))
    new_z = f32(f32(target.motion.z * slowdown) + f32(dir_z * h))

    target.motion.x = clamp_f32(new_x, HORIZ_CLAMP_NEG, HORIZ_CLAMP_POS)
    target.motion.y = new_y if new_y < params.vertical_velocity_cap else params.vertical_velocity_cap
    target.motion.z = clamp_f32(new_z, HORIZ_CLAMP_NEG, HORIZ_CLAMP_POS)

    # 9. Emit knockback event 0x14 (20)
    target.events.append(0x14)

    # 10. ReapplyDefault extra knockback (mode == 0, 0x28cf1c1..0x28cf322)
    if params.extra_knockback_approach == EXTRA_REAPPLY_DEFAULT and params.extra_knockback_power > 0.0:
        ex = params.extra_knockback_power
        ex_dx, ex_dz = get_extra_knockback_direction(xd32, zd32, source, target)
        ex_params = KnockbackParameters(
            power_x=f32(DEFAULT_POWER * ex),
            power_y=f32(DEFAULT_EXTRA_V * ex),
            vertical_velocity_cap=DEFAULT_POWER,
            slowdown_scale=HALF_F,
            scale_with_damage=False,
            slow_down_attacker=(source is None) or (not source.has_pos_component),
            check_legacy_pre_nether_update_knockback=True,
            extra_knockback_power=0.0,
            extra_knockback_approach=EXTRA_REAPPLY_DEFAULT,
        )
        mob_knockback(target, source, 0.0, ex_dx, ex_dz, ex_params, legacy_toggle=legacy_toggle)

    return True


def player_knockback(
    target: ActorState,
    source: Optional[ActorState],
    damage: float,
    xd: float,
    zd: float,
    params: KnockbackParameters,
    *,
    legacy_toggle: bool = False,
) -> bool:
    """Player::knockback (0x185ca00): calls Mob::knockback then queues SetActorMotionPacket (0x29f8e40)."""
    applied = mob_knockback(target, source, damage, xd, zd, params, legacy_toggle=legacy_toggle)
    target.motion_packets_sent += 1
    return applied


def punch_knockback_power(punch_level: int, existing_k: float = 0.0) -> float:
    """ShooterItemComponent::releaseUsing (0x6fe5ee0): Punch 0x14 -> level * 1.6f; 0 does not overwrite."""
    if punch_level > 0:
        return f32(f32(float(punch_level)) * PUNCH_KNOCKBACK_MULT)
    return f32(existing_k)


def projectile_damage(
    speed: float,
    *,
    min_damage: float = 0.0,
    max_damage: float = 0.0,
    uniform_sample: float = 0.0,
    power_multiplier: float = 2.0,
    difficulty_randomization: int = 0,
    difficulty: float = 0.0,
    gaussian_sample: float = 0.0,
    power_level: int = 0,
    impaling_level: int = 0,
    target_is_aquatic: bool = False,
    piercing_level: int = 0,
    pierce_denom: float = 1.0,
    ceil_pre_critical: bool = False,
    is_critical: bool = False,
    crit_uniform_sample: float = 0.0,
    min_critical_damage: int = 0,
    max_critical_damage: int = 1000,
) -> float:
    """ImpactDamageSubcomponent::doOnHitEffect (0x21b3000) damage calculation."""
    min_d = f32(min_damage)
    max_d = f32(max_damage)
    base = f32(min_d + f32(f32(max_d - min_d) * f32(uniform_sample)))
    spd = f32(speed)
    pm = f32(power_multiplier)

    if difficulty_randomization == 1:  # additive
        rand_term = f32(
            f32(f32(difficulty) * DIFFICULTY_RAND_SCALE)
            + f32(f32(gaussian_sample) * GAUSSIAN_RAND_SCALE)
        )
        dmg = f32(f32(base + rand_term) + f32(spd * pm))
    elif difficulty_randomization == 2:  # multiplicative
        rand_term = f32(
            f32(f32(difficulty) * DIFFICULTY_RAND_SCALE)
            + f32(f32(gaussian_sample) * GAUSSIAN_RAND_SCALE)
        )
        dmg = f32(base + f32(spd * f32(pm + rand_term)))
    else:  # none
        dmg = f32(base + f32(spd * pm))

    if power_level > 0:
        power_mult = f32(f32(POWER_ENCHANT_STEP * f32(float(power_level))) + POWER_ENCHANT_BASE)
        dmg = f32(dmg * power_mult)

    if impaling_level > 0 and target_is_aquatic:
        dmg = f32(dmg + f32(IMPALING_PER_LEVEL * f32(float(impaling_level))))

    if piercing_level > 0 and pierce_denom > 0.0:
        dmg = f32(dmg * f32(f32(float(piercing_level)) / f32(pierce_denom)))

    if ceil_pre_critical:
        dmg = f32(math.ceil(dmg))

    if is_critical:
        crit_add = f32(
            f32(f32(HALF_F * dmg) + CRIT_ARROW_BASE_ADD) * f32(crit_uniform_sample)
        )
        dmg = clamp_f32(f32(dmg + crit_add), float(min_critical_damage), float(max_critical_damage))

    return dmg


def apply_projectile_supplementary_knockback(
    target: ActorState,
    proj_vx: float,
    proj_vz: float,
    k_power: float,
    *,
    hurt_result: int = 1,
    damage_accepted: bool = True,
    apply_to_blocking_targets: bool = False,
) -> bool:
    """Supplementary projectile knockback (0x21b3e86..0x21b40b2) and same-tick flag."""
    target.same_tick_projectile_flag = True  # [target+0x391] = 1 at 0x21b4419

    k = f32(k_power)
    vx = f32(proj_vx)
    vz = f32(proj_vz)
    horiz_sq = f32(f32(vx * vx) + f32(vz * vz))

    if hurt_result != 1 or k <= 0.0 or not (damage_accepted or apply_to_blocking_targets) or horiz_sq <= 0.0:
        return False

    if target.is_mob:
        params = KnockbackParameters(
            power_x=f32(DEFAULT_POWER * k),
            power_y=f32(DEFAULT_POWER * k),
            vertical_velocity_cap=DEFAULT_POWER,
            slowdown_scale=HALF_F,
            scale_with_damage=False,
            slow_down_attacker=False,
            check_legacy_pre_nether_update_knockback=False,
            extra_knockback_power=0.0,
            extra_knockback_approach=EXTRA_REAPPLY_DEFAULT,
        )
        return mob_knockback(target, None, 0.0, f32(-vx), f32(-vz), params)

    if target.has_legacy_ecs:
        horiz_len = f32(math.sqrt(horiz_sq))
        actor_push(
            target,
            f32(f32(f32(vx * k) * PROJECTILE_PUSH_HORIZ) / horiz_len),
            PROJECTILE_PUSH_VERT,
            f32(f32(f32(vz * k) * PROJECTILE_PUSH_HORIZ) / horiz_len),
        )
        return True

    return False


@dataclass
class ExplosionResult:
    skipped: bool
    dist_ratio: float
    impact: float
    damage: float
    push: Tuple[float, float, float]


def explosion_entity_effect(
    exp_pos: Tuple[float, float, float],
    diameter: float,
    target_pos: Tuple[float, float, float],
    target_aabb_width: float,
    *,
    exposure: float = 1.0,
    knockback_scaling: float = 1.0,
    damage_scale: float = 1.0,
    fixed_damage: Optional[int] = None,
    knockback_resistance: float = 0.0,
    entity_type: int = 0,
) -> ExplosionResult:
    """Explosion::explode (0xd9ceb0..0xd9f76f) per-entity falloff, damage, and push."""
    ex, ey, ez = f32(exp_pos[0]), f32(exp_pos[1]), f32(exp_pos[2])
    tx, ty, tz = f32(target_pos[0]), f32(target_pos[1]), f32(target_pos[2])
    diam = f32(diameter)

    dx = f32(tx - ex)
    dy = f32(ty - ey)
    dz = f32(tz - ez)
    raw_dist = f32(math.sqrt(f32(f32(dx * dx) + f32(dy * dy) + f32(dz * dz))))

    dist = raw_dist
    if entity_type != WIND_CHARGE_ENTITY_TYPE:
        dist = f32(dist - f32(HALF_F * f32(target_aabb_width)))
        if dist < 0.0:
            dist = f32(0.0)

    if diam <= 0.0:
        return ExplosionResult(True, math.inf, 0.0, 0.0, (0.0, 0.0, 0.0))

    dist_ratio = f32(dist / diam)
    if dist_ratio > ONE_F:
        return ExplosionResult(True, dist_ratio, 0.0, 0.0, (0.0, 0.0, 0.0))

    impact = f32(f32(f32(ONE_F - dist_ratio) * f32(exposure)) * f32(knockback_scaling))

    if fixed_damage is None:
        inner = f32(f32(f32(impact * impact) + impact) * HALF_F)
        damage = f32(f32(f32(f32(inner * EXPLOSION_DAMAGE_MULT) * diam) + ONE_F) * f32(damage_scale))
    else:
        damage = f32(float(fixed_damage))

    if f32(knockback_resistance) >= ONE_F or raw_dist < ZERO_VEC_EPS:
        push = (0.0, 0.0, 0.0)
    else:
        scaled = get_scaled_knockback_force(impact, knockback_resistance)
        push = (
            f32(f32(dx / raw_dist) * scaled),
            f32(f32(dy / raw_dist) * scaled),
            f32(f32(dz / raw_dist) * scaled),
        )

    return ExplosionResult(False, dist_ratio, impact, damage, push)


@dataclass
class HurtOutcome:
    accepted: bool
    applied_damage: float
    invulnerable_time: int
    last_hurt: float
    same_tick_override: bool = False


def apply_hurt(
    target: ActorState,
    incoming_damage: float,
    *,
    cause: int = 1,
    store_last_hurt: bool = True,
) -> HurtOutcome:
    """Mob::_hurt (0x28cd8a0), Player::_hurt (0x2ac6840), and hurtEffects (0x28ce3b8)."""
    incoming = f32(incoming_damage)
    same_tick_override = False

    if target.invulnerable_time > 0 and cause != CAUSE_NONE and cause != CAUSE_VOID_OR_BYPASS:
        if target.invulnerable_time == INVULN_DURATION_TICKS and target.same_tick_projectile_flag:
            same_tick_override = True
            delta = f32(incoming - target.last_hurt)
            if delta <= 0.0:
                delta = f32(0.0)
        elif incoming <= target.last_hurt:
            return HurtOutcome(False, 0.0, target.invulnerable_time, target.last_hurt, False)
        else:
            delta = f32(incoming - target.last_hurt)
            if delta <= LAST_HURT_DELTA_EPS:
                return HurtOutcome(False, 0.0, target.invulnerable_time, target.last_hurt, False)
        applied = delta
    else:
        applied = incoming

    # hurtEffects updates invulnerableTime/hurtTime/lastHurt
    was_invuln = target.invulnerable_time > 0
    target.invulnerable_time = INVULN_DURATION_TICKS
    target.hurt_time = INVULN_DURATION_TICKS
    if not store_last_hurt:
        target.last_hurt = f32(0.0)
    elif was_invuln:
        target.last_hurt = f32(target.last_hurt + applied)
    else:
        target.last_hurt = applied

    return HurtOutcome(True, applied, target.invulnerable_time, target.last_hurt, same_tick_override)


def tick_invulnerability(target: ActorState) -> None:
    """Advance target invulnerability/hurt timers by 1 tick and clear same-tick projectile flag."""
    if target.invulnerable_time > 0:
        target.invulnerable_time -= 1
    if target.hurt_time > 0:
        target.hurt_time -= 1
    target.same_tick_projectile_flag = False


def check_critical_hit(
    damage: float,
    *,
    can_crit: bool = True,
    fall_distance: float = 0.0,
    on_ground: bool = False,
    in_climbable_or_liquid: bool = False,
    has_ecs_78e89f39: bool = False,
    has_blindness: bool = False,
    is_riding: bool = False,
    target_is_mob: bool = True,
) -> Tuple[bool, float, Optional[int]]:
    """Player::attack (0x1752930) 9-gate critical hit check and 1.5f multiplier."""
    dmg = f32(damage)
    gates = (
        dmg > 0.0,
        can_crit,
        f32(fall_distance) > 0.0,
        not on_ground,
        not in_climbable_or_liquid,
        not has_ecs_78e89f39,
        not has_blindness,
        not is_riding,
        target_is_mob,
    )
    if all(gates):
        return (True, f32(dmg * CRIT_DAMAGE_MULT), CRIT_EVENT_ID)
    return (False, dmg, None)


def mace_attack_events(damage: float, fall_distance: float, *, is_mace: bool = True) -> list[int]:
    """Player::attack (0x1752e24..0x1752e5b) Mace smash and damage event thresholds."""
    events: list[int] = []
    dmg = f32(damage)
    fall = f32(fall_distance)
    if is_mace and fall >= MACE_SMASH_FALL_THRESHOLD:
        events.append(0x22)
    if dmg >= MACE_DAMAGE_EVENT_18:
        events.append(0x1E)
    if is_mace and dmg >= MACE_DAMAGE_EVENT_100:
        events.append(0x70)
    return events


def fishing_hook_damping(*, grounded_or_attached: bool) -> float:
    """FishingHook tick damping (0x28b2ef0..0x28b3028): 0.5f grounded/attached else 0.92f."""
    return FISHING_HOOK_GROUND_DAMP if grounded_or_attached else FISHING_HOOK_AIR_DAMP


def fishing_hook_pull_in_entity(
    target: ActorState,
    owner_pos: Tuple[float, float, float],
    *,
    send_motion_packet: bool = True,
) -> Tuple[float, float, float]:
    """FishingHook::pullInEntity (0x28b0e40..0x28b106e).

    Exact double-sqrtss lift: sqrt(sqrt(dx^2 + dy^2 + dz^2)) * 0.08f.
    Directly SETS (does NOT +=) target.motion.
    """
    ox, oy, oz = f32(owner_pos[0]), f32(owner_pos[1]), f32(owner_pos[2])
    dx = f32(f32(ox - target.pos.x) * FISHING_HOOK_PULL_SCALE)
    dy = f32(f32(f32(oy + FISHING_HOOK_PULL_Y_OFFSET) - target.pos.y) * FISHING_HOOK_PULL_SCALE)
    dz = f32(f32(oz - target.pos.z) * FISHING_HOOK_PULL_SCALE)

    scaled_len = f32(math.sqrt(f32(f32(f32(dx * dx) + f32(dy * dy)) + f32(dz * dz))))
    lift = f32(f32(math.sqrt(scaled_len)) * FISHING_HOOK_PULL_LIFT_SCALE)

    target.motion.x = dx
    target.motion.y = f32(dy + lift)
    target.motion.z = dz
    if send_motion_packet:
        target.motion_packets_sent += 1
    return target.motion.as_tuple()


def explosion_get_seen_percent(
    exp_pos: Tuple[float, float, float],
    box_min: Tuple[float, float, float],
    box_max: Tuple[float, float, float],
    is_visible: Optional[object] = None,
) -> float:
    """Explosion::getSeenPercent (0x1ba78f0..0x1ba7c76).

    If `is_visible` is None, all rays are treated as unblocked (miss).
    Otherwise `is_visible(sample_pos, exp_pos)` returns True when clip misses / is non-blocking.
    """
    ex, ey, ez = f32(exp_pos[0]), f32(exp_pos[1]), f32(exp_pos[2])
    min_x, min_y, min_z = f32(box_min[0]), f32(box_min[1]), f32(box_min[2])
    max_x, max_y, max_z = f32(box_max[0]), f32(box_max[1]), f32(box_max[2])

    # 1. Inside-AABB fast path (0x1ba7964..0x1ba79b4)
    if min_x <= ex <= max_x and min_y <= ey <= max_y and min_z <= ez <= max_z:
        return ONE_F

    # 2. Grid step sizes (0x1ba79be..0x1ba7a00)
    step_x = f32(ONE_F / f32(f32(f32(max_x - min_x) * f32(2.0)) + ONE_F))
    step_y = f32(ONE_F / f32(f32(f32(max_y - min_y) * f32(2.0)) + ONE_F))
    step_z = f32(ONE_F / f32(f32(f32(max_z - min_z) * f32(2.0)) + ONE_F))
    if step_x < 0.0 or step_y < 0.0 or step_z < 0.0:
        return f32(0.0)

    # 3. Centering offsets (0x1ba7a01..0x1ba7ab5)
    x_offset = f32(f32(ONE_F - f32(math.floor(f32(ONE_F / step_x)) * step_x)) * HALF_F)
    z_offset = f32(f32(ONE_F - f32(math.floor(f32(ONE_F / step_z)) * step_z)) * HALF_F)

    visible = 0
    total = 0
    tz = f32(0.0)
    while tz <= ONE_F:
        ty = f32(0.0)
        while ty <= ONE_F:
            tx = f32(0.0)
            while tx <= ONE_F:
                sample = (
                    f32(f32(min_x + f32(f32(max_x - min_x) * tx)) + x_offset),
                    f32(min_y + f32(f32(max_y - min_y) * ty)),
                    f32(f32(min_z + f32(f32(max_z - min_z) * tz)) + z_offset),
                )
                hit_clear = True if is_visible is None else bool(is_visible(sample, (ex, ey, ez)))
                if hit_clear:
                    visible += 1
                total += 1
                tx = f32(tx + step_x)
            ty = f32(ty + step_y)
        tz = f32(tz + step_z)

    if total == 0:
        return f32(0.0)
    return f32(f32(float(visible)) / f32(float(total)))


def player_is_blocking(*, flag_blocking: bool, has_shield: bool, use_ticks_elapsed: int) -> bool:
    """Player::isBlocking (0x17476f0..0x17477b5): >= 5-tick shield raise delay."""
    return bool(flag_blocking and has_shield and int(use_ticks_elapsed) >= SHIELD_RAISE_DELAY_TICKS)


def shield_recoil_params() -> KnockbackParameters:
    """Mob::blockedByShield (0x28d95b0) KnockbackParameters from 0xb950d20."""
    return KnockbackParameters(
        power_x=SHIELD_RECOIL_POWER,
        power_y=SHIELD_RECOIL_POWER,
        vertical_velocity_cap=DEFAULT_POWER,
        slowdown_scale=HALF_F,
        scale_with_damage=False,
        slow_down_attacker=False,
        check_legacy_pre_nether_update_knockback=False,
        extra_knockback_power=0.0,
        extra_knockback_approach=EXTRA_REAPPLY_DEFAULT,
    )


def can_block_damage_source(
    *,
    is_blocking: bool,
    cause: int,
    dot_2d: float,
    custom_id: int = 0,
    piercing_level: int = 0,
) -> bool:
    """Player::canBlockDamageSource (0x1747920) + Piercing bypass (0x17516cb)."""
    if not is_blocking:
        return False
    cause_ok = (0 <= cause <= 0x17 and bool(SHIELD_BLOCKABLE_CAUSE_MASK & (1 << cause))) or (
        cause == CAUSE_CUSTOM and custom_id == SHIELD_CUSTOM_ID
    )
    if not cause_ok:
        return False
    if f32(dot_2d) <= 0.0:
        return False
    if cause == CAUSE_PROJECTILE and piercing_level > 0:
        return False
    return True


def shield_disable_ticks(*, cause: int, attacker_has_axe: bool) -> int:
    """ShieldItem::getCooldownTime (vt+0x338 = 0x193f300): 100 ticks (5.0 s) on melee axe hit."""
    if cause == CAUSE_ENTITY_ATTACK and attacker_has_axe:
        return SHIELD_DISABLE_TICKS
    return 0


def shield_durability_loss(damage: float) -> int:
    """Player::_hurt (0x1751196..0x17511b4): int(floorf(damage) + 1.0f)."""
    return int(f32(f32(math.floor(f32(damage))) + ONE_F))


def resistance_damage_multiplier(amplifier: int, *, cause: int = CAUSE_ENTITY_ATTACK) -> float:
    """HealthAttributeDelegate::calculateChange (0x2ac8425..0x2ac847b): Resistance (11).

    Bypasses causes {0, 12, 13, 16}. amp > 3 (Resistance V+) returns 0.0f.
    """
    if cause in RESISTANCE_BYPASS_CAUSES:
        return ONE_F
    if amplifier > 3:
        return f32(0.0)
    if amplifier < 0:
        return ONE_F
    return f32(ONE_F + f32(f32(float(amplifier + 1)) * RESISTANCE_STEP))


def armor_damage_multiplier(
    damage: float,
    armor: float,
    toughness: float = 0.0,
    *,
    cause: int = CAUSE_ENTITY_ATTACK,
    has_helmet: bool = False,
) -> float:
    """Mob::getDamageAfterArmorAbsorb (0x28d4420) returning remaining damage after helmet+armor."""
    dmg = f32(-abs(f32(damage)))  # internal negative HP delta convention
    if 0 <= cause <= 31 and (ARMOR_BYPASS_MASK & (1 << cause)):
        return f32(-dmg)
    if cause in (CAUSE_FALL, CAUSE_STALAGMITE):
        return f32(-dmg)
    if has_helmet and 0 <= cause <= 31 and (HELMET_REDUCTION_MASK & (1 << cause)):
        dmg = f32(dmg * HELMET_REDUCTION_MULT)
    arm = f32(armor)
    tgh = f32(toughness)
    denom = f32(f32(2.0) + f32(tgh * f32(0.25)))
    defense = f32(arm + f32(dmg / denom))
    if defense > f32(20.0):
        red = f32(0.8)
    else:
        floor_arm = f32(arm * f32(0.2))
        eff = defense if defense > floor_arm else floor_arm
        red = f32(eff / f32(25.0))
    return f32(-(f32(dmg * f32(ONE_F - red))))


def hurt_effects_skips_zero_damage(cause: int) -> bool:
    """ActorDamageSource::vtable[+0x48] (0xa10260): skips hurtEffects/KB on dmg<=0 ONLY for 5 or 29."""
    return cause in (CAUSE_FALL, CAUSE_STALAGMITE)


def apply_hurt_with_knockback(
    target: ActorState,
    source: Optional[ActorState],
    incoming_damage: float,
    xd: float,
    zd: float,
    *,
    cause: int = CAUSE_ENTITY_ATTACK,
    params: Optional[KnockbackParameters] = None,
    store_last_hurt: bool = True,
) -> Tuple[HurtOutcome, bool]:
    """Full i-frame -> hurtEffects -> Mob::knockback causal chain (0x28cd8a0 -> 0x28ce300 -> 0x28cecc0).

    Higher-damage hits during hurtTime > 0 reset both timers to 10, accumulate lastHurt,
    and re-invoke Mob::knockback with damage = delta.
    """
    outcome = apply_hurt(target, incoming_damage, cause=cause, store_last_hurt=store_last_hurt)
    if not outcome.accepted:
        return (outcome, False)
    if outcome.applied_damage <= 0.0 and hurt_effects_skips_zero_damage(cause):
        return (outcome, False)
    kb_params = default_knockback_parameters() if params is None else params
    kb_applied = mob_knockback(target, source, outcome.applied_damage, xd, zd, kb_params)
    return (outcome, kb_applied)
