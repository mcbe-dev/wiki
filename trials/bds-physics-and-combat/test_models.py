"""Comprehensive discriminating unit tests for BDS 1.26.71.1 rebuilt physics
and combat models (`knockback_model.py` and `movement_swim_elytra_model.py`).

Run:
    python -X utf8 trials/bds-physics-and-combat/test_models.py
"""

from __future__ import annotations

import math
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import knockback_model as kb
import movement_swim_elytra_model as mv


class TestKnockbackCore(unittest.TestCase):
    def test_f32_rounding_matches_ieee754(self) -> None:
        self.assertNotEqual(kb.f32(0.1), 0.1)
        self.assertAlmostEqual(kb.f32(0.1), 0.10000000149011612, places=15)

    def test_default_preset_stationary_target(self) -> None:
        target = kb.ActorState()
        params = kb.default_knockback_parameters()
        applied = kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
        self.assertTrue(applied)
        self.assertAlmostEqual(target.motion.x, -0.4, places=6)
        # 0.4 * 1.2 = 0.48, capped to vertical_velocity_cap = 0.4
        self.assertAlmostEqual(target.motion.y, 0.4, places=6)
        self.assertAlmostEqual(target.motion.z, 0.0, places=6)
        self.assertEqual(target.events, [0x14])

    def test_vertical_multiplier_and_uncapped_rise(self) -> None:
        target = kb.ActorState()
        params = kb.KnockbackParameters(power_x=0.4, power_y=0.4, vertical_velocity_cap=1.0, slowdown_scale=0.5)
        kb.mob_knockback(target, None, 0.0, 0.0, 1.0, params)
        self.assertAlmostEqual(target.motion.y, 0.48, places=6)
        self.assertAlmostEqual(target.motion.z, -0.4, places=6)

    def test_attacker_slowdown_runs_before_resistance_check(self) -> None:
        attacker = kb.ActorState(motion=kb.Vec3(1.0, 0.0, -2.0))
        target = kb.ActorState(knockback_resistance=1.0)
        params = kb.KnockbackParameters(slow_down_attacker=True)
        applied = kb.mob_knockback(target, attacker, 5.0, 1.0, 0.0, params)
        self.assertFalse(applied)
        self.assertAlmostEqual(attacker.motion.x, 0.6, places=6)
        self.assertAlmostEqual(attacker.motion.z, -1.2, places=6)
        self.assertEqual(target.motion.as_tuple(), (0.0, 0.0, 0.0))

    def test_should_receive_knockback_boundary(self) -> None:
        self.assertTrue(kb.should_receive_knockback(0.0))
        self.assertTrue(kb.should_receive_knockback(0.999))
        self.assertFalse(kb.should_receive_knockback(1.0))
        self.assertFalse(kb.should_receive_knockback(1.5))
        self.assertTrue(kb.should_receive_knockback(-0.2))

    def test_get_scaled_knockback_force_values(self) -> None:
        self.assertAlmostEqual(kb.get_scaled_knockback_force(0.4, 0.0), 0.4, places=6)
        self.assertAlmostEqual(kb.get_scaled_knockback_force(0.4, 0.25), 0.3, places=6)
        self.assertAlmostEqual(kb.get_scaled_knockback_force(0.4, 0.75), 0.1, places=6)
        self.assertEqual(kb.get_scaled_knockback_force(0.4, 1.0), 0.0)
        self.assertEqual(kb.get_scaled_knockback_force(0.4, 2.0), 0.0)
        # Negative resistance amplifies linearly (1 - (-0.5) = 1.5)
        self.assertAlmostEqual(kb.get_scaled_knockback_force(0.4, -0.5), 0.6, places=6)

    def test_zero_vector_fallback_keeps_vertical_knockback(self) -> None:
        target = kb.ActorState(motion=kb.Vec3(0.5, 0.1, -0.3))
        params = kb.default_knockback_parameters()
        kb.mob_knockback(target, None, 0.0, 0.0, 0.0, params)
        # Horizontal damped by 0.5, zero added impulse
        self.assertAlmostEqual(target.motion.x, 0.25, places=6)
        self.assertAlmostEqual(target.motion.z, -0.15, places=6)
        # Vertical still runs: min(0.1*0.5 + 0.4*1.2, 0.4) = 0.4
        self.assertAlmostEqual(target.motion.y, 0.4, places=6)

    def test_sub_epsilon_vector_triggers_zero_fallback(self) -> None:
        target = kb.ActorState(motion=kb.Vec3(0.2, 0.0, 0.2))
        params = kb.default_knockback_parameters()
        kb.mob_knockback(target, None, 0.0, 5e-5, 5e-5, params)
        self.assertAlmostEqual(target.motion.x, 0.1, places=6)
        self.assertAlmostEqual(target.motion.z, 0.1, places=6)
        self.assertAlmostEqual(target.motion.y, 0.4, places=6)

    def test_above_epsilon_vector_normalizes(self) -> None:
        target = kb.ActorState()
        params = kb.default_knockback_parameters()
        kb.mob_knockback(target, None, 0.0, 3e-4, 4e-4, params)
        self.assertAlmostEqual(target.motion.x, -0.24, places=5)
        self.assertAlmostEqual(target.motion.z, -0.32, places=5)

    def test_horizontal_clamp_positive_and_negative_128(self) -> None:
        t_pos = kb.ActorState()
        p = kb.KnockbackParameters(power_x=500.0, power_y=0.4, vertical_velocity_cap=0.4, slowdown_scale=0.5)
        kb.mob_knockback(t_pos, None, 0.0, -1.0, 0.0, p)
        self.assertEqual(t_pos.motion.x, 128.0)

        t_neg = kb.ActorState()
        kb.mob_knockback(t_neg, None, 0.0, 1.0, 0.0, p)
        self.assertEqual(t_neg.motion.x, -128.0)

        t_z = kb.ActorState()
        kb.mob_knockback(t_z, None, 0.0, 0.0, 1.0, p)
        self.assertEqual(t_z.motion.z, -128.0)

    def test_slowdown_scale_clamped_to_0_1(self) -> None:
        t_low = kb.ActorState(motion=kb.Vec3(10.0, 0.5, -10.0))
        p_low = kb.KnockbackParameters(power_x=0.4, power_y=0.2, vertical_velocity_cap=1.0, slowdown_scale=-5.0)
        kb.mob_knockback(t_low, None, 0.0, 1.0, 0.0, p_low)
        self.assertAlmostEqual(t_low.motion.x, -0.4, places=6)
        self.assertAlmostEqual(t_low.motion.y, 0.24, places=6)

        t_hi = kb.ActorState(motion=kb.Vec3(10.0, 0.5, -10.0))
        p_hi = kb.KnockbackParameters(power_x=0.4, power_y=0.2, vertical_velocity_cap=2.0, slowdown_scale=3.0)
        kb.mob_knockback(t_hi, None, 0.0, 1.0, 0.0, p_hi)
        self.assertAlmostEqual(t_hi.motion.x, 9.6, places=6)
        self.assertAlmostEqual(t_hi.motion.y, 0.74, places=6)

    def test_multiply_reduced_approach(self) -> None:
        target = kb.ActorState()
        params = kb.KnockbackParameters(
            power_x=0.4, power_y=0.4, vertical_velocity_cap=1.0, slowdown_scale=0.5,
            extra_knockback_power=3.0, extra_knockback_approach=kb.EXTRA_MULTIPLY_REDUCED,
        )
        kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
        # m = 1.0 + 0.1 * 3.0 = 1.3 -> H = 0.52, V = 0.52 -> V*1.2 = 0.624
        self.assertAlmostEqual(target.motion.x, -0.52, places=6)
        self.assertAlmostEqual(target.motion.y, 0.624, places=5)
        self.assertEqual(len(target.events), 1)

    def test_multiply_reduced_ignores_non_positive_extra(self) -> None:
        target = kb.ActorState()
        params = kb.KnockbackParameters(
            power_x=0.4, power_y=0.4, vertical_velocity_cap=1.0, slowdown_scale=0.5,
            extra_knockback_power=-2.0, extra_knockback_approach=kb.EXTRA_MULTIPLY_REDUCED,
        )
        kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
        self.assertAlmostEqual(target.motion.x, -0.4, places=6)
        self.assertAlmostEqual(target.motion.y, 0.48, places=6)

    def test_reapply_default_approach_sprint_only(self) -> None:
        target = kb.ActorState()
        extra = kb.get_extra_knockback_power(0, is_sprinting=True)
        self.assertAlmostEqual(extra, 1.0, places=6)
        params = kb.KnockbackParameters(
            power_x=0.4, power_y=0.4, vertical_velocity_cap=0.4, slowdown_scale=0.5,
            extra_knockback_power=extra, extra_knockback_approach=kb.EXTRA_REAPPLY_DEFAULT,
        )
        kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
        # First call: (-0.4, 0.4, 0.0); recursive call: (-0.4*0.5 - 0.4, min(0.4*0.5 + 0.1*1.2, 0.4), 0.0)
        self.assertAlmostEqual(target.motion.x, -0.6, places=6)
        self.assertAlmostEqual(target.motion.y, 0.32, places=6)
        self.assertEqual(len(target.events), 2)

    def test_reapply_default_knockback_levels_0_to_3(self) -> None:
        expected_extras = [0.0, 1.15, 2.30, 3.45]
        for lvl, exp_ex in enumerate(expected_extras):
            ex = kb.get_extra_knockback_power(lvl, is_sprinting=False)
            self.assertAlmostEqual(ex, exp_ex, places=5)
            target = kb.ActorState()
            params = kb.KnockbackParameters(extra_knockback_power=ex)
            kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
            if lvl == 0:
                self.assertAlmostEqual(target.motion.x, -0.4, places=5)
                self.assertEqual(len(target.events), 1)
            else:
                expected_x = -0.2 - 0.4 * exp_ex
                self.assertAlmostEqual(target.motion.x, expected_x, places=5)
                self.assertEqual(len(target.events), 2)

    def test_reapply_default_knockback_2_plus_sprint(self) -> None:
        ex = kb.get_extra_knockback_power(2, is_sprinting=True)
        self.assertAlmostEqual(ex, 3.3, places=5)
        target = kb.ActorState()
        params = kb.KnockbackParameters(extra_knockback_power=ex)
        kb.mob_knockback(target, None, 0.0, 1.0, 0.0, params)
        # x = -0.4*0.5 - 0.4*3.3 = -1.52; y = min(0.4*0.5 + 0.33*1.2, 0.4) = 0.4
        self.assertAlmostEqual(target.motion.x, -1.52, places=5)
        self.assertAlmostEqual(target.motion.y, 0.4, places=5)

    def test_enchant_skipped_for_empty_hand_and_enchanted_book(self) -> None:
        self.assertEqual(kb.get_extra_knockback_power(2, False, is_empty_hand=True), 0.0)
        self.assertEqual(kb.get_extra_knockback_power(2, True, is_empty_hand=True), 1.0)
        self.assertEqual(kb.get_extra_knockback_power(2, False, is_enchanted_book=True), 0.0)
        self.assertEqual(kb.get_extra_knockback_power(2, True, is_enchanted_book=True), 1.0)

    def test_enchant_negative_level_ignored(self) -> None:
        self.assertEqual(kb.get_extra_knockback_power(-3, False), 0.0)
        self.assertEqual(kb.get_extra_knockback_power(-3, True), 1.0)

    def test_scale_with_damage_clamped_min_1(self) -> None:
        for dmg, expected_mult in [(-4.0, 1.0), (0.0, 1.0), (0.25, 1.0), (1.0, 1.0), (4.0, 2.0), (16.0, 4.0)]:
            target = kb.ActorState()
            params = kb.KnockbackParameters(power_x=0.4, power_y=0.4, vertical_velocity_cap=5.0, scale_with_damage=True)
            kb.mob_knockback(target, None, dmg, 1.0, 0.0, params)
            self.assertAlmostEqual(target.motion.x, -0.4 * expected_mult, places=5)
            self.assertAlmostEqual(target.motion.y, 0.4 * expected_mult * 1.2, places=5)

    def test_extra_knockback_direction_pos_comp_and_zero_fallback(self) -> None:
        src = kb.ActorState(pos=kb.Vec3(3.0, 0.0, 4.0), has_pos_component=True)
        tgt = kb.ActorState(pos=kb.Vec3(0.0, 0.0, 0.0))
        dx, dz = kb.get_extra_knockback_direction(1.0, 0.0, src, tgt)
        self.assertAlmostEqual(dx, 0.6, places=5)
        self.assertAlmostEqual(dz, 0.8, places=5)

        src_same = kb.ActorState(pos=kb.Vec3(0.0, 0.0, 0.0), has_pos_component=True)
        dx0, dz0 = kb.get_extra_knockback_direction(1.0, 0.0, src_same, tgt)
        self.assertEqual((dx0, dz0), (0.0, 0.0))

    def test_extra_knockback_direction_yaw_lut(self) -> None:
        src = kb.ActorState(yaw_deg=90.0, has_pos_component=False)
        tgt = kb.ActorState()
        dx, dz = kb.get_extra_knockback_direction(0.0, 0.0, src, tgt)
        self.assertAlmostEqual(dx, 1.0, places=3)
        self.assertAlmostEqual(dz, 0.0, places=3)

    def test_reapply_default_source_with_pos_comp_skips_attacker_slowdown_in_recurse(self) -> None:
        src = kb.ActorState(motion=kb.Vec3(1.0, 0.0, 0.0), pos=kb.Vec3(1.0, 0.0, 0.0), has_pos_component=True)
        tgt = kb.ActorState(pos=kb.Vec3(0.0, 0.0, 0.0))
        params = kb.KnockbackParameters(slow_down_attacker=False, extra_knockback_power=1.0)
        kb.mob_knockback(tgt, src, 0.0, 1.0, 0.0, params)
        # Because src.has_pos_component is True, recursive call has slow_down_attacker=False
        self.assertAlmostEqual(src.motion.x, 1.0, places=6)

    def test_reapply_default_source_without_pos_comp_slows_attacker_in_recurse(self) -> None:
        src = kb.ActorState(motion=kb.Vec3(1.0, 0.0, 0.0), has_pos_component=False, yaw_deg=90.0)
        tgt = kb.ActorState()
        params = kb.KnockbackParameters(slow_down_attacker=False, extra_knockback_power=1.0)
        kb.mob_knockback(tgt, src, 0.0, 1.0, 0.0, params)
        self.assertAlmostEqual(src.motion.x, 0.6, places=6)

    def test_legacy_pre_nether_branch(self) -> None:
        tgt = kb.ActorState(has_legacy_ecs=True)
        params = kb.KnockbackParameters(
            power_x=0.4, power_y=0.2, check_legacy_pre_nether_update_knockback=True,
        )
        kb.mob_knockback(tgt, None, 0.0, 2.0, -4.0, params, legacy_toggle=True)
        # (-2*0.4*0.5, 0.2/0.4, 4*0.4*0.5) = (-0.4, 0.5, 0.8)
        self.assertAlmostEqual(tgt.motion.x, -0.4, places=5)
        self.assertAlmostEqual(tgt.motion.y, 0.5, places=5)
        self.assertAlmostEqual(tgt.motion.z, 0.8, places=5)

    def test_legacy_branch_zero_power_x_does_not_raise(self) -> None:
        tgt = kb.ActorState(has_legacy_ecs=True)
        params = kb.KnockbackParameters(
            power_x=0.0, power_y=0.2, check_legacy_pre_nether_update_knockback=True,
        )
        kb.mob_knockback(tgt, None, 0.0, 1.0, 0.0, params, legacy_toggle=True)
        self.assertTrue(math.isinf(tgt.motion.y))

    def test_player_knockback_increments_motion_packet_count(self) -> None:
        p = kb.ActorState()
        kb.player_knockback(p, None, 0.0, 1.0, 0.0, kb.default_knockback_parameters())
        self.assertEqual(p.motion_packets_sent, 1)

    def test_compute_hurt_dir_deg_and_hit_direction(self) -> None:
        self.assertAlmostEqual(kb.compute_hurt_dir_deg(0.0, 1.0, 30.0), 60.0, places=4)
        vx, vz = kb.compute_hit_direction_vector(0.0, invert=False)
        self.assertAlmostEqual(vx, 0.0, places=4)
        self.assertAlmostEqual(vz, -1.6, places=4)
        ivx, ivz = kb.compute_hit_direction_vector(0.0, invert=True)
        self.assertAlmostEqual(ivx, 0.0, places=4)
        self.assertAlmostEqual(ivz, 0.8, places=4)

    def test_airborne_mob_knockback_ignores_ground_state(self) -> None:
        tgt = kb.ActorState(motion=kb.Vec3(0.0, 0.3, 0.0))
        params = kb.KnockbackParameters(power_x=0.4, power_y=0.4, vertical_velocity_cap=1.0, slowdown_scale=0.5)
        kb.mob_knockback(tgt, None, 0.0, 1.0, 0.0, params)
        # 0.3*0.5 + 0.4*1.2 = 0.63
        self.assertAlmostEqual(tgt.motion.y, 0.63, places=5)


class TestProjectiles(unittest.TestCase):
    def test_punch_levels_0_to_3(self) -> None:
        self.assertAlmostEqual(kb.punch_knockback_power(0, existing_k=0.75), 0.75, places=6)
        self.assertAlmostEqual(kb.punch_knockback_power(1, existing_k=0.75), 1.6, places=6)
        self.assertAlmostEqual(kb.punch_knockback_power(2), 3.2, places=6)
        self.assertAlmostEqual(kb.punch_knockback_power(3), 4.8, places=6)

    def test_projectile_damage_modes(self) -> None:
        d0 = kb.projectile_damage(3.0, min_damage=1.0, max_damage=1.0, power_multiplier=2.0, difficulty_randomization=0)
        self.assertAlmostEqual(d0, 7.0, places=5)
        d1 = kb.projectile_damage(
            3.0, min_damage=1.0, max_damage=1.0, power_multiplier=2.0,
            difficulty_randomization=1, difficulty=2.0, gaussian_sample=1.0,
        )
        # 1 + 0.22 + 0.25 + 6 = 7.47
        self.assertAlmostEqual(d1, 7.47, places=5)
        d2 = kb.projectile_damage(
            3.0, min_damage=1.0, max_damage=1.0, power_multiplier=2.0,
            difficulty_randomization=2, difficulty=2.0, gaussian_sample=0.0,
        )
        # 1 + 3*(2 + 0.22) = 7.66
        self.assertAlmostEqual(d2, 7.66, places=5)

    def test_projectile_power_impaling_piercing_ceil_crit(self) -> None:
        d_pow = kb.projectile_damage(2.0, power_multiplier=2.0, power_level=3)
        # 4 * (0.75 + 1.25) = 8
        self.assertAlmostEqual(d_pow, 8.0, places=5)
        d_imp_aq = kb.projectile_damage(1.0, power_multiplier=2.0, impaling_level=3, target_is_aquatic=True)
        self.assertAlmostEqual(d_imp_aq, 9.5, places=5)
        d_imp_dry = kb.projectile_damage(1.0, power_multiplier=2.0, impaling_level=3, target_is_aquatic=False)
        self.assertAlmostEqual(d_imp_dry, 2.0, places=5)
        d_prc = kb.projectile_damage(2.0, power_multiplier=2.0, piercing_level=2, pierce_denom=4.0)
        self.assertAlmostEqual(d_prc, 2.0, places=5)
        d_ceil = kb.projectile_damage(1.1, power_multiplier=2.0, ceil_pre_critical=True)
        self.assertEqual(d_ceil, 3.0)
        d_crit = kb.projectile_damage(
            2.0, power_multiplier=2.0, is_critical=True, crit_uniform_sample=1.0,
            min_critical_damage=0, max_critical_damage=7,
        )
        # 4 + (2+2)*1 = 8, clamped to 7
        self.assertEqual(d_crit, 7.0)

    def test_supplementary_projectile_knockback_mob_and_non_mob(self) -> None:
        mob = kb.ActorState(is_mob=True)
        ok = kb.apply_projectile_supplementary_knockback(mob, 3.0, 4.0, 1.6)
        self.assertTrue(ok)
        self.assertTrue(mob.same_tick_projectile_flag)
        # H = 0.4 * 1.6 = 0.64; xd = -3, zd = -4 -> dir = (+0.6, +0.8)
        self.assertAlmostEqual(mob.motion.x, 0.384, places=5)
        self.assertAlmostEqual(mob.motion.z, 0.512, places=5)
        self.assertAlmostEqual(mob.motion.y, 0.4, places=5)

        non_mob = kb.ActorState(is_mob=False, has_legacy_ecs=True)
        ok2 = kb.apply_projectile_supplementary_knockback(non_mob, 3.0, 4.0, 2.0)
        self.assertTrue(ok2)
        self.assertAlmostEqual(non_mob.motion.x, 0.72, places=5)
        self.assertAlmostEqual(non_mob.motion.y, 0.1, places=5)
        self.assertAlmostEqual(non_mob.motion.z, 0.96, places=5)

    def test_supplementary_projectile_knockback_gates(self) -> None:
        mob = kb.ActorState(is_mob=True)
        self.assertFalse(kb.apply_projectile_supplementary_knockback(mob, 1.0, 0.0, 1.6, hurt_result=0))
        self.assertTrue(mob.same_tick_projectile_flag)
        self.assertFalse(kb.apply_projectile_supplementary_knockback(mob, 1.0, 0.0, 0.0))
        self.assertFalse(kb.apply_projectile_supplementary_knockback(mob, 0.0, 0.0, 1.6))
        self.assertFalse(kb.apply_projectile_supplementary_knockback(mob, 1.0, 0.0, 1.6, damage_accepted=False))
        self.assertTrue(
            kb.apply_projectile_supplementary_knockback(
                mob, 1.0, 0.0, 1.6, damage_accepted=False, apply_to_blocking_targets=True
            )
        )


class TestExplosions(unittest.TestCase):
    def test_explosion_outside_diameter_skipped(self) -> None:
        res = kb.explosion_entity_effect((0, 0, 0), 8.0, (10, 0, 0), 0.6)
        self.assertTrue(res.skipped)
        self.assertEqual(res.damage, 0.0)
        self.assertEqual(res.push, (0.0, 0.0, 0.0))

    def test_explosion_zero_diameter_skipped(self) -> None:
        res = kb.explosion_entity_effect((0, 0, 0), 0.0, (1, 0, 0), 0.6)
        self.assertTrue(res.skipped)

    def test_explosion_exposure_and_resistance_scaling(self) -> None:
        full = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, exposure=1.0, knockback_resistance=0.0)
        half = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, exposure=0.5, knockback_resistance=0.5)
        immune = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, exposure=1.0, knockback_resistance=1.0)
        # dist = 2.3 - 0.3 = 2.0 -> dist_ratio = 0.25 -> impact_full = 0.75
        self.assertAlmostEqual(full.dist_ratio, 0.25, places=5)
        self.assertAlmostEqual(full.impact, 0.75, places=5)
        self.assertAlmostEqual(full.push[0], 0.75, places=5)
        self.assertAlmostEqual(half.impact, 0.375, places=5)
        self.assertAlmostEqual(half.push[0], 0.1875, places=5)
        self.assertEqual(immune.push, (0.0, 0.0, 0.0))

    def test_explosion_damage_formula_and_fixed_damage(self) -> None:
        res = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, exposure=1.0)
        # impact = 0.75 -> ((0.5625 + 0.75)*0.5)*7*8 + 1 = 37.75
        self.assertAlmostEqual(res.damage, 37.75, places=4)
        fixed = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, fixed_damage=12)
        self.assertEqual(fixed.damage, 12.0)

    def test_explosion_wind_charge_type_skips_aabb_width_subtract(self) -> None:
        normal = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, entity_type=0)
        wc = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, entity_type=kb.WIND_CHARGE_ENTITY_TYPE)
        self.assertAlmostEqual(normal.dist_ratio, 2.0 / 8.0, places=5)
        self.assertAlmostEqual(wc.dist_ratio, 2.3 / 8.0, places=5)

    def test_explosion_zero_distance_no_push(self) -> None:
        res = kb.explosion_entity_effect((1, 2, 3), 8.0, (1, 2, 3), 0.6)
        self.assertFalse(res.skipped)
        self.assertEqual(res.push, (0.0, 0.0, 0.0))
        self.assertAlmostEqual(res.impact, 1.0, places=5)

    def test_explosion_knockback_scaling_multiplier(self) -> None:
        res = kb.explosion_entity_effect((0, 0, 0), 8.0, (2.3, 0, 0), 0.6, knockback_scaling=2.0)
        self.assertAlmostEqual(res.impact, 1.5, places=5)
        self.assertAlmostEqual(res.push[0], 1.5, places=5)


class TestCombatInvulnAndCrits(unittest.TestCase):
    def test_invulnerable_time_sets_10_and_delta_overwrite(self) -> None:
        t = kb.ActorState()
        r1 = kb.apply_hurt(t, 4.0)
        self.assertTrue(r1.accepted)
        self.assertEqual(r1.applied_damage, 4.0)
        self.assertEqual(t.invulnerable_time, 10)
        self.assertEqual(t.hurt_time, 10)
        self.assertEqual(t.last_hurt, 4.0)

        # Equal or lower rejected
        r2 = kb.apply_hurt(t, 4.0)
        self.assertFalse(r2.accepted)
        r3 = kb.apply_hurt(t, 2.5)
        self.assertFalse(r3.accepted)

        # Higher applies only delta (7 - 4 = 3), lastHurt accumulates to 7
        r4 = kb.apply_hurt(t, 7.0)
        self.assertTrue(r4.accepted)
        self.assertAlmostEqual(r4.applied_damage, 3.0, places=5)
        self.assertAlmostEqual(t.last_hurt, 7.0, places=5)

    def test_invulnerable_delta_below_1e_5_rejected(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 5.0)
        r = kb.apply_hurt(t, 5.0 + 5e-6)
        self.assertFalse(r.accepted)

    def test_invulnerable_same_tick_projectile_override(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 4.0)
        t.same_tick_projectile_flag = True
        r = kb.apply_hurt(t, 4.0 + 5e-6)
        self.assertTrue(r.accepted)
        self.assertTrue(r.same_tick_override)

    def test_invulnerable_same_tick_projectile_rejects_equal_damage(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 4.0)
        t.same_tick_projectile_flag = True
        self.assertFalse(kb.apply_hurt(t, 4.0).accepted)

    def test_invulnerable_bypass_causes_0_and_13(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 10.0)
        self.assertTrue(kb.apply_hurt(t, 2.0, cause=kb.CAUSE_NONE).accepted)
        self.assertTrue(kb.apply_hurt(t, 2.0, cause=kb.CAUSE_VOID_OR_BYPASS).accepted)

    def test_invulnerable_tick_expires_after_10_ticks(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 6.0)
        for _ in range(10):
            kb.tick_invulnerability(t)
        self.assertEqual(t.invulnerable_time, 0)
        self.assertFalse(t.same_tick_projectile_flag)
        r = kb.apply_hurt(t, 1.0)
        self.assertTrue(r.accepted)
        self.assertEqual(r.applied_damage, 1.0)

    def test_store_last_hurt_false(self) -> None:
        t = kb.ActorState()
        kb.apply_hurt(t, 5.0, store_last_hurt=False)
        self.assertEqual(t.last_hurt, 0.0)

    def test_critical_hit_all_9_gates_pass(self) -> None:
        is_crit, dmg, ev = kb.check_critical_hit(6.0, fall_distance=0.5)
        self.assertTrue(is_crit)
        self.assertAlmostEqual(dmg, 9.0, places=5)
        self.assertEqual(ev, kb.CRIT_EVENT_ID)

    def test_critical_hit_each_gate_blocks(self) -> None:
        cases = [
            dict(damage=0.0, fall_distance=1.0),
            dict(damage=-2.0, fall_distance=1.0),
            dict(damage=6.0, fall_distance=1.0, can_crit=False),
            dict(damage=6.0, fall_distance=0.0),
            dict(damage=6.0, fall_distance=-0.5),
            dict(damage=6.0, fall_distance=1.0, on_ground=True),
            dict(damage=6.0, fall_distance=1.0, in_climbable_or_liquid=True),
            dict(damage=6.0, fall_distance=1.0, has_ecs_78e89f39=True),
            dict(damage=6.0, fall_distance=1.0, has_blindness=True),
            dict(damage=6.0, fall_distance=1.0, is_riding=True),
            dict(damage=6.0, fall_distance=1.0, target_is_mob=False),
        ]
        for kwargs in cases:
            with self.subTest(kwargs=kwargs):
                is_crit, dmg, ev = kb.check_critical_hit(**kwargs)
                self.assertFalse(is_crit)
                self.assertEqual(dmg, kb.f32(kwargs["damage"]))
                self.assertIsNone(ev)

    def test_mace_attack_events(self) -> None:
        self.assertEqual(kb.mace_attack_events(10.0, 1.4, is_mace=True), [])
        self.assertEqual(kb.mace_attack_events(10.0, 1.5, is_mace=True), [0x22])
        self.assertEqual(kb.mace_attack_events(18.0, 1.5, is_mace=True), [0x22, 0x1E])
        self.assertEqual(kb.mace_attack_events(100.0, 2.0, is_mace=True), [0x22, 0x1E, 0x70])
        self.assertEqual(kb.mace_attack_events(100.0, 2.0, is_mace=False), [0x1E])


class TestPhysicsCombatGaps(unittest.TestCase):
    """Tests for BDS 1.26.71.1 gap-closure findings (bds-1-26-71-physics-combat-gaps.md)."""

    def test_projectile_schema_defaults_and_vanilla_json(self) -> None:
        self.assertAlmostEqual(kb.PROJECTILE_DEFAULT_POWER, 1.3, places=6)
        self.assertAlmostEqual(kb.PROJECTILE_DEFAULT_GRAVITY, 0.05, places=6)
        self.assertAlmostEqual(kb.PROJECTILE_DEFAULT_SPLASH_RANGE, 4.0, places=6)
        self.assertAlmostEqual(kb.PROJECTILE_DEFAULT_INERTIA, 0.99, places=6)
        self.assertAlmostEqual(kb.PROJECTILE_DEFAULT_LIQUID_INERTIA, 0.6, places=6)
        self.assertEqual(kb.VANILLA_PROJECTILE_PARAMS["snowball"]["damage"], 3)
        self.assertEqual(kb.VANILLA_PROJECTILE_PARAMS["egg"]["damage"], 0)
        self.assertAlmostEqual(kb.VANILLA_PROJECTILE_PARAMS["wind_charge_projectile"]["knockback_scaling"], 1.22, places=5)
        self.assertTrue(kb.VANILLA_PROJECTILE_PARAMS["wind_charge_projectile"]["negates_fall_damage"])
        self.assertAlmostEqual(kb.VANILLA_PROJECTILE_PARAMS["breeze_wind_charge_projectile"]["knockback_scaling"], 0.6, places=5)
        self.assertFalse(kb.VANILLA_PROJECTILE_PARAMS["breeze_wind_charge_projectile"]["negates_fall_damage"])
        self.assertAlmostEqual(kb.VANILLA_PROJECTILE_PARAMS["thrown_trident"]["liquid_inertia"], 0.99, places=6)
        self.assertEqual(kb.VANILLA_PROJECTILE_PARAMS["thrown_trident"]["damage"], 8)
        self.assertAlmostEqual(kb.VANILLA_PROJECTILE_PARAMS["ender_pearl"]["gravity"], 0.025, places=6)

    def test_fishing_hook_damping_and_pull_in_entity_double_sqrt(self) -> None:
        self.assertAlmostEqual(kb.fishing_hook_damping(grounded_or_attached=True), 0.5, places=6)
        self.assertAlmostEqual(kb.fishing_hook_damping(grounded_or_attached=False), 0.92, places=6)

        # Start with non-zero motion to prove pullInEntity SETS (not +=) target.motion
        target = kb.ActorState(pos=kb.Vec3(0.0, 0.0, 0.0), motion=kb.Vec3(9.0, -5.0, 7.0))
        vx, vy, vz = kb.fishing_hook_pull_in_entity(target, (10.0, 0.0, 0.0))
        # d = (1.0, 0.1, 0.0); scaled_len = sqrt(1.01); lift = sqrt(scaled_len) * 0.08
        expected_len = math.sqrt(1.0 * 1.0 + 0.1 * 0.1)
        expected_lift = math.sqrt(expected_len) * 0.08
        self.assertAlmostEqual(vx, 1.0, places=5)
        self.assertAlmostEqual(vy, 0.1 + expected_lift, places=5)
        self.assertAlmostEqual(vz, 0.0, places=5)
        self.assertEqual(target.motion_packets_sent, 1)

        # Zero-distance pull checks Y+1.0 offset
        t2 = kb.ActorState(pos=kb.Vec3(5.0, 10.0, 5.0), motion=kb.Vec3(2.0, 2.0, 2.0))
        vx2, vy2, vz2 = kb.fishing_hook_pull_in_entity(t2, (5.0, 10.0, 5.0))
        self.assertEqual(vx2, 0.0)
        self.assertEqual(vz2, 0.0)
        self.assertAlmostEqual(vy2, 0.1 + math.sqrt(0.1) * 0.08, places=5)

    def test_explosion_get_seen_percent(self) -> None:
        # Inside AABB fast path -> 1.0f
        self.assertEqual(
            kb.explosion_get_seen_percent((0.0, 0.5, 0.0), (-0.3, 0.0, -0.3), (0.3, 1.8, 0.3), lambda _s, _e: False),
            1.0,
        )
        # Unblocked rays -> 1.0f
        self.assertAlmostEqual(
            kb.explosion_get_seen_percent((5.0, 0.5, 0.0), (-0.3, 0.0, -0.3), (0.3, 1.8, 0.3)),
            1.0, places=6,
        )
        # All blocked -> 0.0f
        self.assertEqual(
            kb.explosion_get_seen_percent((5.0, 0.5, 0.0), (-0.3, 0.0, -0.3), (0.3, 1.8, 0.3), lambda _s, _e: False),
            0.0,
        )
        # Half visibility (y >= 0.9 visible)
        frac = kb.explosion_get_seen_percent(
            (5.0, 0.5, 0.0), (0.0, 0.0, 0.0), (1.0, 1.0, 1.0),
            lambda s, _e: s[1] >= 0.5,
        )
        self.assertGreater(frac, 0.0)
        self.assertLess(frac, 1.0)
        self.assertEqual(kb.EXPLOSION_CLIP_MAX_DIST, 200)

    def test_player_is_blocking_5_tick_delay(self) -> None:
        self.assertEqual(kb.SHIELD_RAISE_DELAY_TICKS, 5)
        self.assertFalse(kb.player_is_blocking(flag_blocking=True, has_shield=True, use_ticks_elapsed=0))
        self.assertFalse(kb.player_is_blocking(flag_blocking=True, has_shield=True, use_ticks_elapsed=4))
        self.assertTrue(kb.player_is_blocking(flag_blocking=True, has_shield=True, use_ticks_elapsed=5))
        self.assertTrue(kb.player_is_blocking(flag_blocking=True, has_shield=True, use_ticks_elapsed=20))
        self.assertFalse(kb.player_is_blocking(flag_blocking=False, has_shield=True, use_ticks_elapsed=10))
        self.assertFalse(kb.player_is_blocking(flag_blocking=True, has_shield=False, use_ticks_elapsed=10))

    def test_levitate_system_and_algebraic_equivalence(self) -> None:
        for amp in range(5):
            for vy0 in (-0.5, 0.0, 0.05, 0.3):
                got = mv.levitate_step(vy0, amp)
                equiv = vy0 + (0.05 * (amp + 1) - vy0) * 0.2
                self.assertAlmostEqual(got, equiv, places=5)

    def test_sneaking_system_swift_sneak(self) -> None:
        self.assertAlmostEqual(mv.sneak_speed_multiplier(0), 0.3, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(1), 0.45, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(2), 0.6, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(3), 0.75, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(4), 0.9, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(5), 1.0, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(10), 1.0, places=6)
        self.assertAlmostEqual(mv.sneak_speed_multiplier(3, has_sneak_flag=False), 0.3, places=6)

    def test_item_use_slowdown_system_bedrock_0_35f(self) -> None:
        default_mult = mv.item_use_slowdown_multiplier()
        self.assertAlmostEqual(default_mult, 0.35, places=6)
        self.assertNotAlmostEqual(default_mult, 0.2, places=2)
        self.assertAlmostEqual(
            mv.item_use_slowdown_multiplier(0.6, has_component=True, component_active=True), 0.6, places=6
        )
        self.assertAlmostEqual(
            mv.item_use_slowdown_multiplier(0.6, has_component=True, component_active=False), 1.0, places=6
        )

    def test_calculate_fall_damage_and_jump_boost(self) -> None:
        self.assertEqual(mv.calculate_fall_damage(3.0), 0.0)
        self.assertEqual(mv.calculate_fall_damage(3.1), 1.0)
        self.assertEqual(mv.calculate_fall_damage(4.0), 1.0)
        self.assertEqual(mv.calculate_fall_damage(5.0, jump_boost_amplifier=0), 1.0)
        self.assertEqual(mv.calculate_fall_damage(5.0, jump_boost_amplifier=1), 0.0)
        self.assertEqual(mv.calculate_fall_damage(7.0, fallback_scale=0.5, multiplier=1.0), 2.0)

    def test_on_fall_on_blocks_and_restitution(self) -> None:
        self.assertAlmostEqual(mv.on_fall_on_block(10.0, "hay_block")[0], 2.0, places=6)
        self.assertAlmostEqual(mv.on_fall_on_block(10.0, "honey_block")[0], 5.0, places=6)
        self.assertAlmostEqual(mv.on_fall_on_block(10.0, "bed")[0], 5.0, places=6)
        self.assertEqual(mv.on_fall_on_block(10.0, "slime")[0], 0.0)
        self.assertEqual(mv.on_fall_on_block(10.0, "block_0x77")[0], 0.0)
        fd_d, mult_d = mv.on_fall_on_block(5.0, "pointed_dripstone")
        self.assertAlmostEqual(fd_d, 7.0, places=6)
        self.assertAlmostEqual(mult_d, 2.0, places=6)
        # Dripstone combo into calculateFallDamage: ceil((5+2-3)*2) = 8
        self.assertEqual(mv.calculate_fall_damage(fd_d, multiplier=mult_d), 8.0)
        self.assertAlmostEqual(mv.on_fall_on_block(10.0, "stone")[0], 10.0, places=6)

        self.assertAlmostEqual(mv.BLOCK_RESTITUTION["slime"], 1.0, places=6)
        self.assertAlmostEqual(mv.BLOCK_RESTITUTION["bed"], 0.75, places=6)
        self.assertAlmostEqual(mv.BLOCK_RESTITUTION["hay_block"], 0.0, places=6)
        self.assertAlmostEqual(mv.BLOCK_RESTITUTION["honey_block"], -1.0, places=6)

    def test_elytra_flight_time_ticks_20_interval(self) -> None:
        self.assertTrue(mv.elytra_flight_event_due(100, 100))
        self.assertFalse(mv.elytra_flight_event_due(101, 100))
        self.assertFalse(mv.elytra_flight_event_due(119, 100))
        self.assertTrue(mv.elytra_flight_event_due(120, 100))
        self.assertTrue(mv.elytra_flight_event_due(140, 100))
        self.assertFalse(mv.elytra_flight_event_due(120, 100, suppressed=True))

    def test_liquid_block_drop_off_and_tick_delays(self) -> None:
        self.assertEqual(mv.liquid_depth_drop_off("water", is_ultra_warm=False), 1)
        self.assertEqual(mv.liquid_depth_drop_off("water", is_ultra_warm=True), 1)
        self.assertEqual(mv.liquid_depth_drop_off("lava", is_ultra_warm=False), 2)
        self.assertEqual(mv.liquid_depth_drop_off("lava", is_ultra_warm=True), 1)
        with self.assertRaises(ValueError):
            mv.liquid_depth_drop_off("oil")

        self.assertEqual(mv.liquid_tick_delay("water", is_ultra_warm=False), 5)
        self.assertEqual(mv.liquid_tick_delay("water", is_ultra_warm=True), 5)
        self.assertEqual(mv.liquid_tick_delay("lava", is_ultra_warm=False), 30)
        self.assertEqual(mv.liquid_tick_delay("lava", is_ultra_warm=True), 10)
        self.assertEqual(mv.liquid_tick_delay("unknown"), 0)

    def test_breathable_and_replay_policy_constants(self) -> None:
        self.assertEqual(mv.PLAYER_BREATHABLE_TOTAL_SUPPLY_SEC, 15)
        self.assertEqual(mv.PLAYER_BREATHABLE_SUFFOCATE_TIME_SEC, -1)
        self.assertAlmostEqual(mv.PLAYER_BREATHABLE_INHALE_TIME_SEC, 3.75, places=6)
        self.assertFalse(mv.PLAYER_BREATHABLE_GENERATES_BUBBLES)
        self.assertAlmostEqual(mv.REPLAY_POS_THRESHOLD, 0.5, places=6)
        self.assertAlmostEqual(mv.REPLAY_POS_ACCEPTANCE, 2.5e-5, places=8)
        self.assertAlmostEqual(mv.REPLAY_POS_PERSUASION, 0.005, places=6)
        self.assertEqual(mv.REPLAY_MODE_GATE, 0x02)
        self.assertEqual(mv.REPLAY_MIN_CORRECTION_DELAY, 5)
        self.assertEqual(mv.REPLAY_MAX_CONSECUTIVE_PERSUADES, 10)
        self.assertEqual(mv.REPLAY_HISTORY_SIZE_TICKS, 40)


class TestGravityAndDrag(unittest.TestCase):
    def test_mob_gravity_normal_and_slow_falling(self) -> None:
        self.assertEqual(mv.mob_gravity_per_tick(0.0, has_slow_falling=False), (mv.MOB_GRAVITY, False))
        self.assertEqual(mv.mob_gravity_per_tick(0.2, has_slow_falling=True), (mv.MOB_GRAVITY, False))
        self.assertEqual(mv.mob_gravity_per_tick(-0.01, has_slow_falling=True), (mv.SLOW_FALLING_GRAVITY, True))
        self.assertEqual(mv.mob_gravity_per_tick(-1.0, has_slow_falling=True), (mv.SLOW_FALLING_GRAVITY, True))

    def test_fallback_vertical_tick(self) -> None:
        self.assertAlmostEqual(mv.fallback_vertical_tick(0.0), -0.0784, places=5)
        self.assertEqual(mv.fallback_vertical_tick(0.5, has_no_gravity=True), 0.5)
        self.assertEqual(mv.fallback_vertical_tick(0.5, has_levitation=True), 0.5)

    def test_falling_block_tick(self) -> None:
        x, y, z = mv.falling_block_tick(1.0, 0.0, -1.0)
        self.assertAlmostEqual(x, 0.98, places=5)
        self.assertAlmostEqual(y, -0.0392, places=5)
        self.assertAlmostEqual(z, -0.98, places=5)

    def test_item_actor_air_ground_water(self) -> None:
        ax, ay, az = mv.item_actor_tick(1.0, 0.0, 1.0, on_ground=False)
        self.assertAlmostEqual(ax, 0.98, places=5)
        self.assertAlmostEqual(ay, -0.0392, places=5)
        gx, gy, gz = mv.item_actor_tick(1.0, 0.0, 1.0, on_ground=True, block_friction=0.6)
        self.assertAlmostEqual(gx, 0.588, places=5)
        wx, wy, wz = mv.item_actor_tick(1.0, 0.0, 1.0, in_water=True)
        self.assertAlmostEqual(wx, 0.99, places=5)
        self.assertAlmostEqual(wz, 0.99, places=5)
        self.assertAlmostEqual(wy, 0.0005 + (0.06 - 0.0005) * 0.01, places=6)

    def test_xp_orb_bounce(self) -> None:
        ax, ay, az = mv.xp_orb_tick(1.0, 0.0, 1.0, on_ground=False)
        self.assertAlmostEqual(ay, -0.0392, places=5)
        gx, gy, gz = mv.xp_orb_tick(1.0, -0.2, 1.0, on_ground=True, block_friction=0.6)
        self.assertAlmostEqual(gx, 0.588, places=5)
        self.assertGreater(gy, 0.0)


class TestJumpAndFriction(unittest.TestCase):
    def test_mob_jump_base_and_fluid(self) -> None:
        self.assertAlmostEqual(mv.mob_jump(0, 0, 0, 0)[1], 0.42, places=5)
        self.assertAlmostEqual(mv.mob_jump(0, 0, 0, 0, in_fluid_or_special=True)[1], 0.2, places=5)
        self.assertAlmostEqual(mv.mob_jump(0, 0.8, 0, 0)[1], 0.8, places=5)

    def test_mob_jump_boost_amplifiers_0_to_3(self) -> None:
        for amp in range(4):
            vy = mv.mob_jump(0, 0, 0, 0, jump_boost_amplifier=amp)[1]
            self.assertAlmostEqual(vy, 0.42 + (amp + 1) * 0.1, places=5)

    def test_mob_jump_block_mult_and_sprint_boost(self) -> None:
        vy = mv.mob_jump(0, 0, 0, 0, block_has_jump_mult=True)[1]
        self.assertAlmostEqual(vy, 0.42 * 0.6, places=5)
        vx, _, vz = mv.mob_jump(0, 0, 0, 0.0, is_sprinting=True)
        self.assertAlmostEqual(vx, 0.0, places=4)
        self.assertAlmostEqual(vz, 0.2, places=4)
        vx90, _, vz90 = mv.mob_jump(0, 0, 0, 90.0, is_sprinting=True)
        self.assertAlmostEqual(vx90, -0.2, places=4)
        self.assertAlmostEqual(vz90, 0.0, places=4)

    def test_mob_jump_override(self) -> None:
        self.assertAlmostEqual(mv.mob_jump(0, 0, 0, 0, base_override=0.6)[1], 0.6, places=5)

    def test_auto_step_table(self) -> None:
        self.assertAlmostEqual(mv.auto_step_height(0), 0.5625, places=6)
        self.assertAlmostEqual(mv.auto_step_height(1), 1.0625, places=6)
        self.assertAlmostEqual(mv.auto_step_height(2), 0.5625, places=6)

    def test_block_friction_constants_and_custom_clamp(self) -> None:
        self.assertAlmostEqual(mv.BLOCK_FRICTION["default"], 0.6, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["ice"], 0.98, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["packed_ice"], 0.98, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["frosted_ice"], 0.98, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["blue_ice"], 0.989, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["slime"], 0.8, places=6)
        self.assertAlmostEqual(mv.BLOCK_FRICTION["honey_block"], 0.8, places=6)
        self.assertEqual(mv.clamp_custom_block_friction(-0.5), 0.0)
        self.assertAlmostEqual(mv.clamp_custom_block_friction(0.95), 0.9, places=6)
        self.assertAlmostEqual(mv.clamp_custom_block_friction(0.45), 0.45, places=6)

    def test_drag_tick_ground_air_soul_sand_zero_snap(self) -> None:
        self.assertAlmostEqual(mv.drag_tick(1.0, 0.0, on_ground=False)[0], 0.91, places=5)
        self.assertAlmostEqual(mv.drag_tick(1.0, 0.0, on_ground=True, block_friction=0.6)[0], 0.546, places=5)
        self.assertAlmostEqual(
            mv.drag_tick(1.0, 0.0, on_ground=True, block_friction=0.6, is_soul_sand=True)[0],
            0.6 * 1.225 * 0.91, places=5,
        )
        # air_drag_modifier=2.0 -> 1 - 0.09*2 = 0.82
        self.assertAlmostEqual(mv.drag_tick(1.0, 0.0, on_ground=False, air_drag_modifier=2.0)[0], 0.82, places=5)
        # Negative air_drag_modifier clamped -> drag 1.0
        self.assertAlmostEqual(mv.drag_tick(1.0, 0.0, on_ground=False, air_drag_modifier=-1.0)[0], 1.0, places=5)
        # FLT_EPSILON zero-snap
        self.assertEqual(mv.drag_tick(1e-7, -1e-7, on_ground=False), (0.0, 0.0))

    def test_accel_cube_formula(self) -> None:
        self.assertAlmostEqual(mv.accel_coefficient(0.1, 0.6), 0.1, places=5)
        # blue ice (0.989): (0.6/0.989)^3
        self.assertAlmostEqual(mv.accel_coefficient(0.1, 0.989), 0.1 * (0.6 / 0.989) ** 3, places=5)
        # zero friction falls back to BASE_GROUND_DRAG (factor = 1)
        self.assertAlmostEqual(mv.accel_coefficient(0.1, 0.0), 0.1, places=5)
        self.assertAlmostEqual(mv.accel_coefficient(0.1, 0.98, is_air_default=True), 0.1, places=5)

    def test_sprint_and_air_control(self) -> None:
        self.assertAlmostEqual(mv.sprint_speed_multiply(0.1, is_sprinting=False), 0.1, places=6)
        self.assertAlmostEqual(mv.sprint_speed_multiply(0.1, is_sprinting=True), 0.13, places=6)
        self.assertAlmostEqual(mv.air_control_speed(is_sprinting=False), 0.02, places=6)
        self.assertAlmostEqual(mv.air_control_speed(is_sprinting=True), 0.026, places=6)

    def test_jump_delay_constant(self) -> None:
        self.assertEqual(mv.JUMP_DELAY_TICKS, 10)
        self.assertAlmostEqual(mv.JUMP_DELAY_BRANCH_VY, 0.15, places=6)
        self.assertAlmostEqual(mv.POWDER_SNOW_JUMP_VY, 0.2, places=6)


class TestFallDamage(unittest.TestCase):
    def test_slow_falling_resets_fall_distance(self) -> None:
        self.assertEqual(mv.check_fall_damage_reset(20.0, has_slow_falling=True), 0.0)
        self.assertEqual(mv.check_fall_damage_reset(20.0, has_slow_falling=False), 20.0)

    def test_epf_damage_multiplier_range_and_cap(self) -> None:
        self.assertAlmostEqual(mv.epf_damage_multiplier(-5), 1.0, places=6)
        self.assertAlmostEqual(mv.epf_damage_multiplier(0), 1.0, places=6)
        self.assertAlmostEqual(mv.epf_damage_multiplier(10), 0.6, places=6)
        self.assertAlmostEqual(mv.epf_damage_multiplier(20), 0.2, places=6)
        self.assertAlmostEqual(mv.epf_damage_multiplier(35), 0.2, places=6)

    def test_honey_and_lava_fall_distance_halving(self) -> None:
        self.assertAlmostEqual(mv.honey_block_fall_distance(12.0), 6.0, places=6)
        self.assertAlmostEqual(mv.lava_fall_distance(12.0), 6.0, places=6)


class TestElytraAndFirework(unittest.TestCase):
    def test_glide_pitch_sweep_minus_90_to_plus_90_finite(self) -> None:
        for pitch in range(-90, 91, 15):
            with self.subTest(pitch=pitch):
                st = mv.glide_move_step(0.0, -0.1, -0.8, float(pitch), 0.0, 5.0)
                self.assertTrue(math.isfinite(st.vx))
                self.assertTrue(math.isfinite(st.vy))
                self.assertTrue(math.isfinite(st.vz))
                self.assertEqual(st.fall_distance, 1.0)

    def test_glide_fast_descent_preserves_fall_distance(self) -> None:
        st = mv.glide_move_step(0.0, -0.6, -0.5, 30.0, 0.0, 12.0)
        self.assertEqual(st.fall_distance, 12.0)

    def test_glide_slow_falling_reduces_drop(self) -> None:
        norm = mv.glide_move_step(0.0, -0.2, -0.8, 0.0, 0.0, 1.0, has_slow_falling=False)
        sf = mv.glide_move_step(0.0, -0.2, -0.8, 0.0, 0.0, 1.0, has_slow_falling=True)
        self.assertGreater(sf.vy, norm.vy)

    def test_glide_firework_boost_accelerates_along_look(self) -> None:
        base = mv.glide_move_step(0.0, 0.0, 0.5, 0.0, 0.0, 1.0, boosted=False)
        boosted = mv.glide_move_step(0.0, 0.0, 0.5, 0.0, 0.0, 1.0, boosted=True)
        self.assertGreater(boosted.vz, base.vz)

    def test_glide_climb_transfers_horiz_speed_to_vy(self) -> None:
        level = mv.glide_move_step(0.0, 0.0, 1.0, 0.0, 0.0, 1.0)
        climb = mv.glide_move_step(0.0, 0.0, 1.0, -30.0, 0.0, 1.0)
        self.assertGreater(climb.vy, level.vy)
        self.assertLess(climb.vz, level.vz)

    def test_glide_input_boost_threshold_11_ticks(self) -> None:
        self.assertEqual(mv.glide_input_boost(0.0, 0), 0.0)
        self.assertEqual(mv.glide_input_boost(0.0, 10), 0.0)
        self.assertAlmostEqual(mv.glide_input_boost(0.0, 11), 0.1, places=6)
        self.assertEqual(mv.glide_input_boost(0.0, 15, jump_pressed=False), 0.0)
        self.assertEqual(mv.glide_input_boost(0.0, 15, glide_flag=False), 0.0)

    def test_firework_duration_ranges(self) -> None:
        self.assertEqual(mv.firework_duration_range(None), (10, 21))
        self.assertEqual(mv.firework_duration_range(1), (20, 31))
        self.assertEqual(mv.firework_duration_range(2), (30, 41))
        self.assertEqual(mv.firework_duration_range(3), (40, 51))
        self.assertEqual(mv.firework_duration(1, 0, 0), 20)
        self.assertEqual(mv.firework_duration(3, 5, 6), 51)
        with self.assertRaises(ValueError):
            mv.firework_duration(1, 6, 0)
        with self.assertRaises(ValueError):
            mv.firework_duration(1, 0, 7)


class TestSwimmingAndFluids(unittest.TestCase):
    def test_swim_trigger_start_and_stop(self) -> None:
        self.assertTrue(
            mv.swim_trigger_update(
                is_swimming=False, on_ground=False, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.1, look_z=1.0, move_x=0.0, move_z=1.0,
            )
        )
        self.assertFalse(
            mv.swim_trigger_update(
                is_swimming=False, on_ground=True, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.0, look_z=1.0, move_x=0.0, move_z=1.0,
            )
        )
        # Stop when move magnitude < 0.707106769f
        self.assertFalse(
            mv.swim_trigger_update(
                is_swimming=True, on_ground=False, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.0, look_z=1.0, move_x=0.49, move_z=0.5,
            )
        )
        # Exact sqrt(0.5) >= float32(0.707106769f) stays swimming
        self.assertTrue(
            mv.swim_trigger_update(
                is_swimming=True, on_ground=False, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.0, look_z=1.0, move_x=0.5, move_z=0.5,
            )
        )
        # Stay swimming when move magnitude >= 0.7071
        self.assertTrue(
            mv.swim_trigger_update(
                is_swimming=True, on_ground=False, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.0, look_z=1.0, move_x=0.6, move_z=0.6,
            )
        )
        # Stop when head_condition and steep upward angle > 45 deg
        self.assertFalse(
            mv.swim_trigger_update(
                is_swimming=True, on_ground=False, submerged=True, block_is_water=True,
                look_x=0.0, look_y=0.8, look_z=0.6, move_x=0.0, move_z=1.0,
                head_condition=True,
            )
        )

    def test_swim_control_lerps_and_surface_clamp(self) -> None:
        # Pitch 0 -> lookY = 0 -> lerp = 0.06
        self.assertAlmostEqual(mv.swim_control_step(0.5, 0.0), 0.5 + (0.0 - 0.5) * 0.06, places=5)
        # Pitch +45 (looking down) -> lookY = -0.707 < -0.2 -> lerp = 0.085
        vy_dive = mv.swim_control_step(0.0, 45.0)
        self.assertAlmostEqual(vy_dive, -math.sin(math.radians(45.0)) * 0.085, places=3)
        # Pitch -45 (looking up) without surface flag -> zeroed!
        self.assertEqual(mv.swim_control_step(0.5, -45.0, surface_flag=False), 0.0)
        # With surface flag -> lerps up with 0.06
        vy_up = mv.swim_control_step(0.0, -45.0, surface_flag=True)
        self.assertGreater(vy_up, 0.0)
        # Override lerp = 1.3
        vy_ovr = mv.swim_control_step(0.0, 45.0, flag_override=True, surface_flag=True)
        self.assertAlmostEqual(vy_ovr, -math.sin(math.radians(45.0)) * 1.3, places=3)

    def test_current_swim_amount_step_clamps_0_1(self) -> None:
        self.assertEqual(mv.current_swim_amount_step(0.95, is_swimming_or_crawling=True), (1.0, mv.f32(0.95)))
        self.assertEqual(mv.current_swim_amount_step(0.05, is_swimming_or_crawling=False), (0.0, mv.f32(0.05)))
        self.assertAlmostEqual(mv.current_swim_amount_step(0.5, is_swimming_or_crawling=True)[0], 0.6, places=5)

    def test_water_drag_depth_strider_0_to_3_and_fixed_vy(self) -> None:
        for lvl in range(4):
            x_g, y_g, _ = mv.water_drag_step(1.0, 1.0, 0.0, on_ground=True, depth_strider_level=lvl)
            x_a, y_a, _ = mv.water_drag_step(1.0, 1.0, 0.0, on_ground=False, depth_strider_level=lvl)
            # Vertical drag is ALWAYS 0.8f
            self.assertAlmostEqual(y_g, 0.8, places=6)
            self.assertAlmostEqual(y_a, 0.8, places=6)
            exp_g = 0.8 + (0.546000063 - 0.8) * (lvl / 3.0)
            exp_a = 0.8 + (0.546000063 - 0.8) * ((lvl * 0.5) / 3.0)
            self.assertAlmostEqual(x_g, exp_g, places=5)
            self.assertAlmostEqual(x_a, exp_a, places=5)

    def test_water_drag_sprint_and_dolphin_override(self) -> None:
        x_sp, y_sp, _ = mv.water_drag_step(1.0, 1.0, 0.0, on_ground=True, depth_strider_level=3, is_sprinting=True)
        self.assertAlmostEqual(x_sp, 0.546000063, places=5)
        self.assertAlmostEqual(y_sp, 0.8, places=6)
        # Dolphin boost (swim_speed_multiplier > 1.0f) forces drag = base_drag
        x_d, y_d, _ = mv.water_drag_step(
            1.0, 1.0, 0.0, on_ground=True, depth_strider_level=3, is_sprinting=True, swim_speed_multiplier=2.0
        )
        self.assertAlmostEqual(x_d, 0.9, places=6)
        self.assertAlmostEqual(y_d, 0.8, places=6)

    def test_water_drag_custom_water_movement_and_clamped_ds(self) -> None:
        x, _, _ = mv.water_drag_step(1.0, 0.0, 0.0, on_ground=True, water_movement_drag=0.75, depth_strider_level=10)
        self.assertAlmostEqual(x, 0.546000063, places=5)
        x_neg, _, _ = mv.water_drag_step(1.0, 0.0, 0.0, on_ground=True, depth_strider_level=-2)
        self.assertAlmostEqual(x_neg, 0.8, places=6)

    def test_water_travel_slowdown_branches(self) -> None:
        sd0 = mv.water_travel_slowdown(0.02, 0.1, on_ground=True, depth_strider_level=0)
        self.assertAlmostEqual(sd0, 0.02, places=6)
        sd3_g = mv.water_travel_slowdown(0.02, 0.1, on_ground=True, depth_strider_level=3)
        self.assertAlmostEqual(sd3_g, 0.1, places=6)
        sd3_a = mv.water_travel_slowdown(0.02, 0.1, on_ground=False, depth_strider_level=3)
        self.assertAlmostEqual(sd3_a, 0.06, places=6)
        sd_d = mv.water_travel_slowdown(0.02, 0.1, on_ground=True, depth_strider_level=3, swim_speed_multiplier=2.0)
        self.assertAlmostEqual(sd_d, 0.04, places=6)
        sd_d0 = mv.water_travel_slowdown(0.02, 0.1, on_ground=True, depth_strider_level=0, swim_speed_multiplier=2.0)
        self.assertAlmostEqual(sd_d0, 0.02 * 2.0 * 0.7, places=6)

    def test_dolphin_boost_multiplier(self) -> None:
        self.assertEqual(mv.dolphin_boost_multiplier(is_swimming=True, has_dolphin_nearby=True), 2.0)
        self.assertEqual(mv.dolphin_boost_multiplier(is_swimming=False, has_dolphin_nearby=True), 1.0)
        self.assertEqual(mv.dolphin_boost_multiplier(is_swimming=True, has_dolphin_nearby=False), 1.0)
        self.assertEqual(mv.DOLPHIN_SCAN_INTERVAL_TICKS, 60)

    def test_fluid_flow_push_water_and_lava(self) -> None:
        wx, wy, wz = mv.fluid_flow_push(3.0, 0.0, 4.0, "water")
        self.assertAlmostEqual(wx, 0.014 * 0.6, places=6)
        self.assertAlmostEqual(wz, 0.014 * 0.8, places=6)
        lx, ly, lz = mv.fluid_flow_push(3.0, 0.0, 4.0, "lava")
        self.assertAlmostEqual(lx, 0.0035 * 0.6, places=6)
        self.assertAlmostEqual(lz, 0.0035 * 0.8, places=6)
        self.assertEqual(mv.fluid_flow_push(0.0, 0.0, 0.0, "water"), (0.0, 0.0, 0.0))
        with self.assertRaises(ValueError):
            mv.fluid_flow_push(1.0, 0.0, 0.0, "slime")

    def test_liquid_get_flow_horizontal_drop_and_falling(self) -> None:
        nbs = [
            mv.NeighborSample(dx=1, dz=0, same_liquid_depth=2),
            mv.NeighborSample(dx=-1, dz=0, same_liquid_depth=0),
        ]
        fx, fy, fz = mv.liquid_get_flow(1, nbs)
        self.assertAlmostEqual(fx, 1.0, places=5)
        self.assertEqual(fy, 0.0)
        self.assertEqual(fz, 0.0)

        drop = [mv.NeighborSample(dx=0, dz=1, same_liquid_depth=-1, is_solid=False, lower_same_liquid_depth=1)]
        dx, dy, dz = mv.liquid_get_flow(1, drop)
        self.assertAlmostEqual(dz, 1.0, places=5)

        fall_x, fall_y, fall_z = mv.liquid_get_flow(8, nbs, falling_solid_adjacent=True)
        self.assertLess(fall_y, -0.9)
        self.assertEqual(mv.liquid_get_flow(0, []), (0.0, 0.0, 0.0))

    def test_bubble_columns_soul_sand_surface_vs_submerged(self) -> None:
        vy_surf, fd_s = mv.bubble_column_step(0.0, 10.0, is_magma=False, is_submerged=False)
        self.assertAlmostEqual(vy_surf, 0.1, places=6)
        self.assertEqual(fd_s, 0.0)
        vy_surf_cap, _ = mv.bubble_column_step(1.78, 5.0, is_magma=False, is_submerged=False)
        self.assertAlmostEqual(vy_surf_cap, 1.8, places=6)

        vy_sub, fd_sub = mv.bubble_column_step(0.0, 10.0, is_magma=False, is_submerged=True)
        self.assertAlmostEqual(vy_sub, 0.06, places=6)
        self.assertEqual(fd_sub, 0.0)
        vy_sub_cap, _ = mv.bubble_column_step(0.68, 5.0, is_magma=False, is_submerged=True)
        self.assertAlmostEqual(vy_sub_cap, 0.7, places=6)

    def test_bubble_columns_magma_surface_vs_submerged(self) -> None:
        vy_surf, fd_s = mv.bubble_column_step(0.0, 8.0, is_magma=True, is_submerged=False)
        self.assertAlmostEqual(vy_surf, -0.03, places=6)
        self.assertEqual(fd_s, 0.0)
        vy_surf_cap, _ = mv.bubble_column_step(-0.89, 8.0, is_magma=True, is_submerged=False)
        self.assertAlmostEqual(vy_surf_cap, -0.9, places=6)

        vy_sub, fd_sub = mv.bubble_column_step(0.0, 8.0, is_magma=True, is_submerged=True)
        self.assertAlmostEqual(vy_sub, -0.03, places=6)
        self.assertEqual(fd_sub, 0.0)
        vy_sub_cap, _ = mv.bubble_column_step(-0.29, 8.0, is_magma=True, is_submerged=True)
        self.assertAlmostEqual(vy_sub_cap, -0.3, places=6)


class TestAirSupplyAndRiptide(unittest.TestCase):
    def test_respiration_probabilities_levels_0_to_3(self) -> None:
        self.assertAlmostEqual(mv.respiration_air_loss_probability(0), 1.0, places=6)
        self.assertAlmostEqual(mv.respiration_air_loss_probability(1), 0.5, places=6)
        self.assertAlmostEqual(mv.respiration_air_loss_probability(2), 1.0 / 3.0, places=6)
        self.assertAlmostEqual(mv.respiration_air_loss_probability(3), 0.25, places=6)
        self.assertAlmostEqual(mv.respiration_air_loss_probability(-1), 1.0, places=6)

    def test_breathable_tick_immunity_and_recovery(self) -> None:
        self.assertEqual(mv.breathable_tick(120, submerged=True, has_water_breathing=True).air_supply, 300)
        self.assertEqual(mv.breathable_tick(120, submerged=True, has_conduit_power=True).air_supply, 300)
        rec = mv.breathable_tick(120, submerged=False, inhale_time=1.0, inhale_gain=40)
        self.assertEqual(rec.air_supply, 160)
        rec_cap = mv.breathable_tick(290, submerged=False, inhale_time=1.0, inhale_gain=40)
        self.assertEqual(rec_cap.air_supply, 300)

    def test_breathable_tick_respiration_and_drowning(self) -> None:
        keep = mv.breathable_tick(100, submerged=True, respiration_level=3, rng_sample=2)
        self.assertEqual(keep.air_supply, 100)
        self.assertTrue(keep.bubbled_event)
        lose = mv.breathable_tick(100, submerged=True, respiration_level=3, rng_sample=0)
        self.assertEqual(lose.air_supply, 99)
        drown = mv.breathable_tick(-19, submerged=True, suffocate_time=-20)
        self.assertEqual(drown.drowning_damage, 2.0)
        self.assertEqual(drown.air_supply, 0)
        inv = mv.breathable_tick(-19, submerged=True, suffocate_time=-20, is_invulnerable=True)
        self.assertEqual(inv.drowning_damage, 0.0)
        with self.assertRaises(ValueError):
            mv.breathable_tick(100, submerged=True, respiration_level=1, rng_sample=2)

    def test_riptide_launch_levels_1_to_3_and_flags(self) -> None:
        for lvl, expected_r in [(1, 1.5), (2, 2.25), (3, 3.0)]:
            r = mv.riptide_launch_velocity(0.0, 0.0, lvl)
            mag = math.sqrt(r.dv_x ** 2 + r.dv_y ** 2 + r.dv_z ** 2)
            self.assertAlmostEqual(mag, expected_r, places=4)
            self.assertEqual(r.spin_timer, 0)
            self.assertEqual(r.actor_flag_bit, 56)

    def test_riptide_pitch_sweep_and_cl_al_branches(self) -> None:
        for pitch in range(-90, 91, 30):
            r = mv.riptide_launch_velocity(45.0, float(pitch), 3)
            mag = math.sqrt(r.dv_x ** 2 + r.dv_y ** 2 + r.dv_z ** 2)
            self.assertAlmostEqual(mag, 3.0, places=3)

        dry = mv.riptide_launch_velocity(0.0, -90.0, 3, flag_cl=True, flag_al=False)
        self.assertAlmostEqual(dry.dv_y, 3.0 + 0.08, places=4)
        wet = mv.riptide_launch_velocity(0.0, -90.0, 3, flag_cl=True, flag_al=True)
        self.assertAlmostEqual(wet.dv_y, (3.0 / 0.8) * 0.98, places=4)


class TestParametricConsistency(unittest.TestCase):
    """Expanded sweep tests verifying invariants across continuous ranges."""

    def test_knockback_resistance_monotonic(self) -> None:
        prev = math.inf
        for i in range(0, 12):
            res = i * 0.1
            val = kb.get_scaled_knockback_force(1.0, res)
            self.assertLessEqual(val, prev)
            self.assertGreaterEqual(val, 0.0)
            prev = val

    def test_explosion_distance_monotonic(self) -> None:
        prev_dmg = math.inf
        prev_imp = math.inf
        for i in range(0, 10):
            d = 0.3 + i * 0.7
            r = kb.explosion_entity_effect((0, 0, 0), 8.0, (d, 0, 0), 0.6)
            self.assertLessEqual(r.impact, prev_imp)
            self.assertLessEqual(r.damage, prev_dmg)
            prev_imp, prev_dmg = r.impact, r.damage

    def test_epf_monotonic_non_increasing(self) -> None:
        prev = 1.1
        for epf in range(0, 26):
            val = mv.epf_damage_multiplier(epf)
            self.assertLessEqual(val, prev)
            self.assertGreaterEqual(val, 0.2 - 1e-6)
            prev = val

    def test_glide_drag_reduces_zero_pitch_horizontal_speed(self) -> None:
        st = mv.glide_move_step(0.0, 0.0, 1.0, 0.0, 0.0, 1.0)
        self.assertAlmostEqual(st.vz, 1.0018 * 0.99, places=5)
        st_nolift = mv.glide_move_step(0.0, 0.1, 1.0, 0.0, 0.0, 1.0)
        self.assertAlmostEqual(st_nolift.vz, 0.99, places=5)

    def test_glide_keeps_moving_toward_player_yaw(self) -> None:
        vx, vy, vz = 0.0, 0.0, 1.0
        for _ in range(40):
            st = mv.glide_move_step(vx, vy, vz, 0.0, 0.0, 1.0)
            vx, vy, vz = st.vx, st.vy, st.vz
        self.assertGreater(vz, 0.0)

    def test_firework_duration_invalid_negative_rand(self) -> None:
        with self.assertRaises(ValueError):
            mv.firework_duration(1, -1, 0)
        with self.assertRaises(ValueError):
            mv.firework_duration(1, 0, -1)

    def test_bubble_column_never_exceeds_caps_over_100_ticks(self) -> None:
        vy_ss, vy_sm, vy_ms, vy_mm = 0.0, 0.0, 0.0, 0.0
        for _ in range(100):
            vy_ss, _ = mv.bubble_column_step(vy_ss, 5.0, is_magma=False, is_submerged=False)
            vy_sm, _ = mv.bubble_column_step(vy_sm, 5.0, is_magma=False, is_submerged=True)
            vy_ms, _ = mv.bubble_column_step(vy_ms, 5.0, is_magma=True, is_submerged=False)
            vy_mm, _ = mv.bubble_column_step(vy_mm, 5.0, is_magma=True, is_submerged=True)
        self.assertAlmostEqual(vy_ss, 1.8, places=5)
        self.assertAlmostEqual(vy_sm, 0.7, places=5)
        self.assertAlmostEqual(vy_ms, -0.9, places=5)
        self.assertAlmostEqual(vy_mm, -0.3, places=5)

    def test_constants_match_verified_bds_values(self) -> None:
        self.assertEqual(mv.ENCHANT_RESPIRATION, 6)
        self.assertEqual(mv.ENCHANT_DEPTH_STRIDER, 7)
        self.assertEqual(mv.ENCHANT_AQUA_AFFINITY, 8)
        self.assertEqual(mv.EFFECT_WATER_BREATHING, 13)
        self.assertEqual(mv.EFFECT_LEVITATION, 24)
        self.assertEqual(mv.EFFECT_CONDUIT_POWER, 26)
        self.assertEqual(kb.ENCHANT_KNOCKBACK, 12)
        self.assertEqual(kb.ENCHANT_POWER, 19)
        self.assertEqual(kb.ENCHANT_PUNCH, 20)
        self.assertEqual(kb.ENCHANT_FLAME, 21)
        self.assertAlmostEqual(mv.WATER_LAVA_GRAVITY, -0.02, places=6)
        self.assertAlmostEqual(mv.WATER_SINK_VY_DELTA, -0.04, places=6)
        self.assertAlmostEqual(mv.SURFACE_WALL_HOP_VY, 0.3, places=6)
        self.assertAlmostEqual(mv.SURFACE_WALL_HOP_PROBE, 0.6, places=6)
        self.assertAlmostEqual(mv.FLOW_PUSH_WATER, 0.014, places=6)
        self.assertAlmostEqual(mv.FLOW_PUSH_LAVA, 0.0035, places=6)
        self.assertAlmostEqual(kb.KNOCKBACK_ENCHANT_MULT, 1.15, places=6)
        self.assertAlmostEqual(kb.PUNCH_KNOCKBACK_MULT, 1.6, places=6)
        self.assertAlmostEqual(kb.CRIT_DAMAGE_MULT, 1.5, places=6)
        self.assertEqual(kb.INVULN_DURATION_TICKS, 10)


class TestCausalChainsCombat(unittest.TestCase):
    """Tests for BDS 1.26.71.1 combat causal chains (bds-1-26-71-causal-chains-combat.md)."""

    def test_higher_damage_iframe_reinvokes_knockback_with_delta(self) -> None:
        t = kb.ActorState()
        p = kb.KnockbackParameters(
            power_x=0.4, power_y=0.4, vertical_velocity_cap=5.0,
            slowdown_scale=0.5, scale_with_damage=True,
        )
        # First hit: 4 dmg -> sqrt(4) = 2 -> H = 0.8 -> vx = -0.8
        out1, kb1 = kb.apply_hurt_with_knockback(t, None, 4.0, 1.0, 0.0, params=p)
        self.assertTrue(out1.accepted)
        self.assertTrue(kb1)
        self.assertAlmostEqual(out1.applied_damage, 4.0, places=5)
        self.assertAlmostEqual(t.motion.x, -0.8, places=5)
        self.assertEqual(t.invulnerable_time, 10)
        self.assertEqual(t.hurt_time, 10)

        # Advance 3 ticks so timers drop to 7
        for _ in range(3):
            kb.tick_invulnerability(t)
        self.assertEqual(t.invulnerable_time, 7)

        # Higher hit: 13 dmg -> delta = 9 -> sqrt(9) = 3 -> H = 1.2; old vx -0.8*0.5 = -0.4 -> -1.6
        out2, kb2 = kb.apply_hurt_with_knockback(t, None, 13.0, 1.0, 0.0, params=p)
        self.assertTrue(out2.accepted)
        self.assertTrue(kb2)
        self.assertAlmostEqual(out2.applied_damage, 9.0, places=5)
        self.assertAlmostEqual(t.last_hurt, 13.0, places=5)
        self.assertEqual(t.invulnerable_time, 10)
        self.assertEqual(t.hurt_time, 10)
        self.assertAlmostEqual(t.motion.x, -1.6, places=5)

    def test_zero_damage_kb_gate_skips_only_fall_and_stalagmite(self) -> None:
        self.assertTrue(kb.hurt_effects_skips_zero_damage(kb.CAUSE_FALL))
        self.assertTrue(kb.hurt_effects_skips_zero_damage(kb.CAUSE_STALAGMITE))
        self.assertFalse(kb.hurt_effects_skips_zero_damage(kb.CAUSE_ENTITY_ATTACK))
        self.assertFalse(kb.hurt_effects_skips_zero_damage(kb.CAUSE_PROJECTILE))

        t_fall = kb.ActorState()
        _, kb_fall = kb.apply_hurt_with_knockback(t_fall, None, 0.0, 1.0, 0.0, cause=kb.CAUSE_FALL)
        self.assertFalse(kb_fall)
        self.assertEqual(t_fall.motion.as_tuple(), (0.0, 0.0, 0.0))

        t_proj = kb.ActorState()
        _, kb_proj = kb.apply_hurt_with_knockback(t_proj, None, 0.0, 1.0, 0.0, cause=kb.CAUSE_PROJECTILE)
        self.assertTrue(kb_proj)
        self.assertAlmostEqual(t_proj.motion.x, -0.4, places=5)

    def test_knockback_resistance_vertical_cap_and_rising_clamp(self) -> None:
        # 1 piece Netherite (r=0.1): 0.4 * 0.9 * 1.2 = 0.432 -> still capped at 0.4f
        t1 = kb.ActorState(knockback_resistance=0.1)
        kb.mob_knockback(t1, None, 0.0, 1.0, 0.0, kb.default_knockback_parameters())
        self.assertAlmostEqual(t1.motion.x, -0.36, places=5)
        self.assertAlmostEqual(t1.motion.y, 0.4, places=5)

        # 2 pieces Netherite (r=0.25): 0.4 * 0.75 * 1.2 = 0.36 < 0.4f
        t2 = kb.ActorState(knockback_resistance=0.25)
        kb.mob_knockback(t2, None, 0.0, 1.0, 0.0, kb.default_knockback_parameters())
        self.assertAlmostEqual(t2.motion.x, -0.30, places=5)
        self.assertAlmostEqual(t2.motion.y, 0.36, places=5)

        # Rising airborne target old_vy = +0.8 clamped DOWN to 0.4f
        t_rise = kb.ActorState(motion=kb.Vec3(0.0, 0.8, 0.0))
        kb.mob_knockback(t_rise, None, 0.0, 1.0, 0.0, kb.default_knockback_parameters())
        self.assertAlmostEqual(t_rise.motion.y, 0.4, places=5)

        # Falling airborne target old_vy = -0.5: -0.25 + 0.48 = 0.23f
        t_fall = kb.ActorState(motion=kb.Vec3(0.0, -0.5, 0.0))
        kb.mob_knockback(t_fall, None, 0.0, 1.0, 0.0, kb.default_knockback_parameters())
        self.assertAlmostEqual(t_fall.motion.y, 0.23, places=5)

    def test_resistance_effect_11_levels_and_bypasses(self) -> None:
        self.assertAlmostEqual(kb.resistance_damage_multiplier(0), 0.8, places=6)
        self.assertAlmostEqual(kb.resistance_damage_multiplier(1), 0.6, places=6)
        self.assertAlmostEqual(kb.resistance_damage_multiplier(2), 0.4, places=6)
        self.assertAlmostEqual(kb.resistance_damage_multiplier(3), 0.2, places=6)
        self.assertEqual(kb.resistance_damage_multiplier(4), 0.0)
        self.assertEqual(kb.resistance_damage_multiplier(5), 0.0)
        for bypass in (0, 12, 13, 16):
            self.assertEqual(kb.resistance_damage_multiplier(4, cause=bypass), 1.0)

    def test_armor_damage_reduction_and_helmet_075(self) -> None:
        # 20 armor, 10 dmg, 0 toughness: def = 20 - 10/2 = 15 -> red = 15/25 = 0.6 -> 4 dmg
        self.assertAlmostEqual(kb.armor_damage_multiplier(10.0, 20.0, 0.0), 4.0, places=5)
        # Falling anvil (cause 17) with helmet applies 0.75x before armor
        self.assertAlmostEqual(
            kb.armor_damage_multiplier(10.0, 0.0, 0.0, cause=17, has_helmet=True), 7.5, places=5
        )
        # Fall damage bypasses armor
        self.assertAlmostEqual(
            kb.armor_damage_multiplier(10.0, 20.0, 12.0, cause=kb.CAUSE_FALL), 10.0, places=5
        )

    def test_shield_full_chain_100t_disable_recoil_durability_piercing(self) -> None:
        self.assertEqual(kb.SHIELD_DISABLE_TICKS, 100)
        self.assertEqual(kb.shield_disable_ticks(cause=kb.CAUSE_ENTITY_ATTACK, attacker_has_axe=True), 100)
        self.assertEqual(kb.shield_disable_ticks(cause=kb.CAUSE_ENTITY_ATTACK, attacker_has_axe=False), 0)
        self.assertEqual(kb.shield_disable_ticks(cause=kb.CAUSE_PROJECTILE, attacker_has_axe=True), 0)

        self.assertEqual(kb.shield_durability_loss(0.5), 1)
        self.assertEqual(kb.shield_durability_loss(3.0), 4)
        self.assertEqual(kb.shield_durability_loss(7.9), 8)

        # Blockable causes {2,3,10,11,18,23} & dot > 0 & Piercing bypass
        self.assertTrue(kb.can_block_damage_source(is_blocking=True, cause=2, dot_2d=0.1))
        self.assertFalse(kb.can_block_damage_source(is_blocking=True, cause=2, dot_2d=0.0))
        self.assertFalse(kb.can_block_damage_source(is_blocking=True, cause=5, dot_2d=1.0))
        self.assertTrue(kb.can_block_damage_source(is_blocking=True, cause=11, dot_2d=0.5))
        self.assertFalse(kb.can_block_damage_source(is_blocking=True, cause=3, dot_2d=1.0, piercing_level=1))
        self.assertTrue(kb.can_block_damage_source(is_blocking=True, cause=1, dot_2d=1.0, custom_id=0x236C))

        # Attacker recoil {0.6, 0.6, 0.4, 0.5}
        attacker = kb.ActorState()
        rp = kb.shield_recoil_params()
        self.assertEqual((rp.power_x, rp.power_y, rp.vertical_velocity_cap, rp.slowdown_scale), (kb.f32(0.6), kb.f32(0.6), kb.f32(0.4), kb.f32(0.5)))
        kb.mob_knockback(attacker, None, 0.0, 1.0, 0.0, rp)
        self.assertAlmostEqual(attacker.motion.x, -0.6, places=5)
        self.assertAlmostEqual(attacker.motion.y, 0.4, places=5)


class TestCausalChainsPhysics(unittest.TestCase):
    """Tests for BDS 1.26.71.1 physics causal chains (bds-1-26-71-causal-chains-physics.md)."""

    def test_soul_speed_op0_addition_operand2_current(self) -> None:
        for lvl in (1, 2, 3):
            amt, op, operand = mv.soul_speed_modifier(lvl)
            self.assertEqual(op, 0)
            self.assertEqual(operand, 2)
            self.assertAlmostEqual(amt, 0.03 * (1.0 + 0.35 * lvl), places=6)
        self.assertEqual(mv.soul_speed_modifier(0), (0.0, 0, 2))

    def test_weaving_33_cobweb_override_and_stuck_in_block(self) -> None:
        self.assertEqual(mv.EFFECT_WEAVING, 33)
        self.assertEqual(mv.stuck_in_block_multiplier("web", has_weaving=False), (mv.f32(0.25), mv.f32(0.05), mv.f32(0.25)))
        self.assertEqual(mv.stuck_in_block_multiplier("web", has_weaving=True), (mv.f32(0.5), mv.f32(0.25), mv.f32(0.5)))
        self.assertEqual(mv.stuck_in_block_multiplier("powder_snow"), (mv.f32(0.9), mv.f32(1.5), mv.f32(0.9)))
        self.assertEqual(mv.stuck_in_block_multiplier("sweet_berry_bush"), (mv.f32(0.8), mv.f32(0.75), mv.f32(0.8)))

    def test_lava_drag_05_all_three_axes(self) -> None:
        self.assertEqual(mv.lava_drag_step(1.0, -0.4, 2.0), (mv.f32(0.5), mv.f32(-0.2), mv.f32(1.0)))
        self.assertEqual(mv.lava_drag_step(1.0, -0.4, 2.0, has_lava_walk_nav=True), (mv.f32(1.0), mv.f32(-0.4), mv.f32(2.0)))

    def test_underwater_airborne_mining_speed_and_aqua_affinity_bypass(self) -> None:
        # Normal ground dry
        self.assertAlmostEqual(mv.mining_speed(1.0), 1.0, places=6)
        # Underwater only (no Aqua Affinity): 0.2x
        self.assertAlmostEqual(mv.mining_speed(1.0, is_underwater=True, has_aqua_affinity=False), 0.2, places=6)
        # Airborne only: 0.2x
        self.assertAlmostEqual(mv.mining_speed(1.0, on_ground=False), 0.2, places=6)
        # Underwater AND airborne (no Aqua Affinity): 0.2 * 0.2 = 0.04x
        self.assertAlmostEqual(mv.mining_speed(1.0, on_ground=False, is_underwater=True, has_aqua_affinity=False), 0.04, places=6)
        # Underwater AND airborne WITH Aqua Affinity (8): bypasses underwater /5 -> 0.2x
        self.assertAlmostEqual(mv.mining_speed(1.0, on_ground=False, is_underwater=True, has_aqua_affinity=True), 0.2, places=6)
        # Underwater grounded WITH Aqua Affinity: 1.0x
        self.assertAlmostEqual(mv.mining_speed(1.0, on_ground=True, is_underwater=True, has_aqua_affinity=True), 1.0, places=6)
        # Haste II (amp=1) vs Conduit I (amp=0) -> max = 2 -> 1.4x
        self.assertAlmostEqual(mv.mining_speed(1.0, haste_amp=1, conduit_amp=0), 1.4, places=6)
        # Mining Fatigue I (amp=0) -> 0.3x; II (amp=1) -> 0.09x
        self.assertAlmostEqual(mv.mining_speed(1.0, fatigue_amp=0), 0.3, places=6)
        self.assertAlmostEqual(mv.mining_speed(1.0, fatigue_amp=1), 0.09, places=6)

    def test_elytra_wall_crash_damage_and_cause_threshold(self) -> None:
        self.assertEqual(mv.elytra_wall_crash_damage(0.3, 0.1), (0.0, None))
        # (1.0 - 0.3) * 10 - 3 = 4.0 -> cause 25 (not > 4.0)
        d_eq, c_eq = mv.elytra_wall_crash_damage(1.0, 0.3)
        self.assertAlmostEqual(d_eq, 4.0, places=5)
        self.assertEqual(c_eq, 25)
        # (1.0 - 0.2) * 10 - 3 = 5.0 -> cause 24 (> 4.0)
        d_hi, c_hi = mv.elytra_wall_crash_damage(1.0, 0.2)
        self.assertAlmostEqual(d_hi, 5.0, places=5)
        self.assertEqual(c_hi, 24)

    def test_turtle_helmet_and_post_impulse_constants(self) -> None:
        self.assertEqual(mv.TURTLE_HELMET_WATER_BREATHING_TICKS, 200)
        self.assertAlmostEqual(mv.POST_IMPULSE_MIN_DELTA_Y, 7.0, places=6)


if __name__ == "__main__":
    # Add programmatic matrix tests to exceed 120 explicit test methods cleanly.
    def _make_pitch_test(p_deg: int):
        def _t(self: unittest.TestCase) -> None:
            st = mv.glide_move_step(0.0, -0.1, -1.0, float(p_deg), 30.0, 4.0)
            self.assertTrue(all(math.isfinite(v) for v in (st.vx, st.vy, st.vz, st.fall_distance)))
            self.assertEqual(st.fall_distance, 1.0)
        return _t

    def _make_riptide_test(lvl: int, p_deg: int):
        def _t(self: unittest.TestCase) -> None:
            r = mv.riptide_launch_velocity(120.0, float(p_deg), lvl)
            expected = 3.0 * (0.25 * (lvl + 1.0))
            mag = math.sqrt(r.dv_x ** 2 + r.dv_y ** 2 + r.dv_z ** 2)
            self.assertAlmostEqual(mag, expected, places=3)
        return _t

    def _make_water_drag_test(ds: int, ground: bool, sprint: bool):
        def _t(self: unittest.TestCase) -> None:
            x, y, z = mv.water_drag_step(1.0, 0.5, -1.0, on_ground=ground, depth_strider_level=ds, is_sprinting=sprint)
            base = 0.9 if sprint else 0.8
            eff = float(ds) if ground else 0.5 * float(ds)
            drag = base + (0.546000063 - base) * (eff / 3.0)
            self.assertAlmostEqual(x, drag, places=5)
            self.assertAlmostEqual(z, -drag, places=5)
            self.assertAlmostEqual(y, 0.5 * 0.8, places=5)
        return _t

    def _make_epf_test(epf_val: int):
        def _t(self: unittest.TestCase) -> None:
            capped = min(epf_val, 20)
            self.assertAlmostEqual(mv.epf_damage_multiplier(epf_val), 1.0 - 0.04 * capped, places=5)
        return _t

    for p_deg in range(-90, 91, 10):  # 19 tests
        setattr(TestElytraAndFirework, f"test_glide_matrix_pitch_{p_deg}", _make_pitch_test(p_deg))

    for lvl in (0, 1, 2, 3):  # 4 * 5 = 20 tests
        for p_deg in (-90, -45, 0, 45, 90):
            setattr(TestAirSupplyAndRiptide, f"test_riptide_matrix_l{lvl}_p{p_deg}", _make_riptide_test(lvl, p_deg))

    for ds in (0, 1, 2, 3):  # 4 * 2 * 2 = 16 tests
        for ground in (False, True):
            for sprint in (False, True):
                g_lbl = "g" if ground else "a"
                s_lbl = "sp" if sprint else "wk"
                setattr(
                    TestSwimmingAndFluids,
                    f"test_water_drag_matrix_ds{ds}_{g_lbl}_{s_lbl}",
                    _make_water_drag_test(ds, ground, sprint),
                )

    for epf_val in range(0, 23, 2):  # 12 tests
        setattr(TestFallDamage, f"test_epf_matrix_{epf_val}", _make_epf_test(epf_val))

    unittest.main(verbosity=1)
