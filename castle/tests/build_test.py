"""Build regression checks, isolated from the published page."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


class BuildTests(unittest.TestCase):
    def test_interrupted_replace(self):
        with TemporaryDirectory() as folder:
            page = Path(folder) / 'index.html'
            page.write_bytes(b'old')
            with patch.object(Path, 'replace', side_effect=OSError('cannot replace')):
                with self.assertRaises(OSError):
                    build.write_bundle(page, b'new')
            self.assertEqual(page.read_bytes(), b'old')
            self.assertEqual(list(page.parent.iterdir()), [page])
            build.write_bundle(page, b'new')
            self.assertEqual(page.read_bytes(), b'new')

    def test_module_list(self):
        read = build.read
        for case in ('duplicate', 'missing', 'cycle', 'unknown', 'unused'):
            groups = json.loads(read('modules.json'))
            if case == 'duplicate':
                groups['game'].append(groups['game'][0])
            elif case == 'missing':
                groups['game'].pop(0)
            elif case == 'cycle':
                groups['game'].insert(0, '@game')
            elif case == 'unknown':
                groups['game'].append('@unknown')
            else:
                groups['unused'] = []
            def source(name):
                return json.dumps(groups) if name == 'modules.json' else read(name)
            with self.subTest(case=case), patch.object(build, 'read', source):
                with self.assertRaises(ValueError):
                    build.assemble()


if __name__ == '__main__':
    unittest.main()
