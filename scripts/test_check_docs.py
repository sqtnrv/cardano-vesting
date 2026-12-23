import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from check_docs import check_document


class LinkChecks(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.guide = self.root / "spec" / "guide.md"
        self.guide.parent.mkdir()

    def check(self, text):
        self.guide.write_text(text, encoding="utf-8")
        return check_document(self.root, self.guide)

    def test_relative_image_and_parent_link(self):
        (self.guide.parent / "sample image.jpg").touch()
        (self.root / "README.md").touch()
        self.assertEqual(self.check("![img](sample%20image.jpg) [home](../README.md#setup)"), (2, []))

    def test_missing_target_has_location(self):
        _, errors = self.check("# Guide\n[missing](gone.md)")
        self.assertIn("spec/guide.md:2", errors[0])

    def test_existing_target_outside_project_is_rejected(self):
        self.assertEqual(len(self.check("[outside](../../)")[1]), 1)

    def test_transaction_length_and_alphabet(self):
        prefix = "https://preprod.cardanoscan.io/transaction/"
        for suffix, failures in [("a" * 64, 0), ("b" * 63, 1), ("z" * 64, 1)]:
            with self.subTest(suffix=suffix):
                self.assertEqual(len(self.check(f"[tx]({prefix}{suffix})")[1]), failures)
