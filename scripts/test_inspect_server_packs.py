"""Run with python -B scripts/test_inspect_server_packs.py."""
import importlib
import json
from pathlib import Path
import struct
import tempfile
import unittest
import zipfile

scan = importlib.import_module("inspect-server-packs")


def archive(*bodies):
    data = bytearray(struct.pack("<8sII", bytes.fromhex("7d2725b1a0527026"), len(bodies), 1))
    pos = 0
    for i, body in enumerate(bodies):
        data.extend(struct.pack("<248pII", f"{i}.json".encode(), pos, len(body)))
        pos += len(body)
    return bytes(data) + b"".join(bodies)


class Survey(unittest.TestCase):
    def test_layout(self):
        self.assertEqual(list(scan.members(archive())), [])
        data = archive(b"", b"{}")
        self.assertEqual(list(scan.members(data)), [("0.json", b""), ("1.json", b"{}")])
        for invalid in (data[:-1], data + b"x", data[:12], b"x" + data[1:],
                        data[:264] + b"x" + data[265:]):
            with self.assertRaises(ValueError):
                list(scan.members(invalid))

    def test_counting(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ["a", "b"]:
                (root / name).mkdir()
            doc = b'// comment\n{"namespace":"test",}'
            (root/"a"/"ui.json").write_bytes(doc)
            (root/"a"/"ui.brarchive").write_bytes(archive(doc, b"", b"?"))
            with zipfile.ZipFile(root/"b"/"pack.mcpack", "w") as z:
                z.writestr("ui.json", doc)
                z.writestr("unused.js", "throw 1")
            result = scan.survey(root)
            self.assertEqual(result["counts"]["unique"], 3)
            self.assertEqual(result["features"]["ui"], [1, 2])
            self.assertEqual(result["servers"]["a"]["ui"], 2)
            self.assertEqual(result["features"]["unparsed"], [1, 1])
            self.assertEqual(result["features"]["empty"], [1, 1])

    def test_routes_do_not_join_siblings(self):
        panel = dict(factory={"control_ids": {"hit": "@test.mark"}},
                     property_bag={"#collection_length": ["hit"]})
        binding = dict(binding_type="global", binding_name="#menu_slot_poll",
                       binding_name_override="#collection_length")
        doc = dict(namespace="test", panel=panel, other=dict(bindings=[binding]))
        self.assertNotIn("route.poll", set(scan.features(doc)))
        panel["bindings"] = [binding]
        self.assertIn("route.poll", set(scan.features(doc)))

    def test_vanilla_and_exe_are_independent(self):
        compare = importlib.import_module("compare-server-bindings")
        self.assertEqual(compare.ui_key("#collection_length"), 0xd2db8f87)
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            ui = root / "data/resource_packs/vanilla/__brarchive/ui.brarchive"
            ui.parent.mkdir(parents=True)
            ui.write_bytes(archive(b'{"binding_name":"#visible"}'))
            (root/"Minecraft.Windows.exe").write_bytes(bytes.fromhex("878fdbd2"))
            report = root/"results.json"
            report.write_text(json.dumps({"features": {
                "binding_name:#visible": [1, 1],
                "binding_name:#collection_length": [2, 1],
                "binding_name:(#visible)": [3, 1],
            }}))
            self.assertEqual(compare.compare(report, root)["rows"], {
                "#visible": [[1, 1], True, -1],
                "#collection_length": [[2, 1], False, 0],
            })

    def test_contact_same_name_and_event_shapes(self):
        collision = {"expire_on_contact": True}
        lifetime = {"expiration_event": "splash"}
        doc = {"particle_effect": {"components": {
            "minecraft:particle_motion_collision": collision,
            "minecraft:particle_lifetime_events": lifetime,
        }}}
        event = {"event": "splash", "min_speed": 0}
        for value in [event, [event], [{"event": "dust"}, event]]:
            collision["events"] = value
            self.assertIn("collision.shared_expiry", set(scan.features(doc)))
        lifetime["expiration_event"] = "other"
        self.assertNotIn("collision.shared_expiry", set(scan.features(doc)))
        lifetime["expiration_event"] = "splash"
        collision["expire_on_contact"] = False
        self.assertNotIn("collision.expire_with_event", set(scan.features(doc)))

    def test_controls(self):
        ui = Path(__file__).resolve().parents[1]/"addons/slot-poll/rp/ui"
        doc = json.loads((ui/"slot_poll.json").read_text())
        rows = {k[0]: v for c in doc["router"]["controls"] for k,v in c.items() if "@bwsp.row" in k}
        self.assertEqual(set(rows), set("abcde"))
        self.assertEqual(rows["a"]["bindings"][0]["binding_name"], "#form_button_contents")
        self.assertNotIn("bindings", rows["b"])
        self.assertEqual(rows["c"]["bindings"][0]["binding_name"], "#bwsp_missing")
        self.assertEqual(rows["d"]["bindings"], rows["e"]["bindings"])
        tags = [set(scan.routes({**doc["row"], **rows[k]})) for k in "abcde"]
        self.assertEqual([i for i,t in enumerate(tags) if "route.poll" in t], [3])


if __name__ == "__main__":
    unittest.main()
