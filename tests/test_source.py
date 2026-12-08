import unittest, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from collect import merge, parse


class Archive(unittest.TestCase):
    def test_history(self):
        r = merge({}, dict(total=9), "2030-01-01")
        self.assertEqual(
            merge(r, dict(total=8), "2030-01-02")["history"],
            [["2030-01-01", 9], ["2030-01-02", 8]],
        )
        self.assertEqual(merge(r, dict(total=9), "2030-01-01")["history"], r["history"])
        self.assertIsNone(parse("e-1", b""))
        with self.assertRaises(ValueError):
            parse("e-1", b"<html>temporarily unavailable</html>")
