"""Run with python -B scripts/test_inspect_pack_art.py and Pillow."""
import importlib
from pathlib import Path
import tempfile
import unittest
from PIL import Image

survey = importlib.import_module("inspect-pack-art")


class ArtSurvey(unittest.TestCase):
    def test_alpha_excludes_hidden_colors(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder)/"test.png"
            img = Image.new("RGBA",(2,2),(12,34,56,255))
            img.putpixel((0,0),(255,0,0,0))
            img.save(p)
            self.assertIn("cutout", survey.raster(p))
            img.putpixel((0,1),(12,34,56,127))
            img.save(p)
            tags = survey.raster(p)
            self.assertTrue({"intermediate", "one_rgb_alpha", "small_palette"} <= tags)
            self.assertNotIn("cutout",tags)

    def test_effect_keys_are_per_clip(self):
        clips = {"a":{"particle_effects":{"1.0":{}}}, "b":{"sound_effects":{"1.0":{}}}}
        tags = lambda: set(survey.art({"animations":clips}))
        self.assertNotIn("av", tags())
        clips["a"]["sound_effects"] = {"1":{}}
        self.assertIn("av", tags())
        self.assertNotIn("av_same_key", tags())
        clips["a"]["sound_effects"] = {"1.0":{}}
        self.assertIn("av_same_key", tags())

    def test_faces_and_rotation(self):
        cube = {"size":[0,1.5,2],"uv":{"north":{"uv_size":[-1,2],"uv_rotation":90}}}
        d = {"minecraft:geometry":[{"bones":[{"cubes":[cube]}]}]}
        self.assertTrue({"plane","fraction","negative_uv","partial","uv_rotation"} <= set(survey.art(d)))

    def test_step_and_curve(self):
        keys = {"0.0":{"post":[1,2,3],"lerp_mode":"catmullrom"},
                "1.0":{"pre":[1,2,3],"post":[4,5,6]}}
        d = {"animations":{"a":{"bones":{"marker":{"position":keys}}}}}
        self.assertTrue({"pre_post","catmull","track.position"} <= set(survey.art(d)))


if __name__ == "__main__":
    unittest.main()
