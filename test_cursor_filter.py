import unittest
from cursor_filter import CursorFilter, margin


class CursorTests(unittest.TestCase):
    def test_range(self):
        self.assertAlmostEqual(margin(50), .1)
        for level in (0, 50, 100):
            f = CursorFilter()
            self.assertEqual(f.update(0,0,1920,1080,level,0), (0,0))
            for i in range(1,31):
                pos = f.update(1,1,1920,1080,level,i/30)
            self.assertEqual(pos, (1919,1079))

    def test_live_speed(self):
        f = CursorFilter()
        positions = [f.update(.65,.5,1921,1081,s,i/30)[0]
                     for i,s in enumerate((0,50,100))]
        self.assertTrue(positions[0] < positions[1] < positions[2])

    def test_steady_hand(self):
        f = CursorFilter()
        f.update(.5,.5,1921,1081,50,0)
        for i in range(1,61):
            self.assertEqual(f.update(.5+(-1)**i*.0005,.5,1921,1081,50,i/30),(960,540))

    def test_fast_travel(self):
        for fps in (15,30,60):
            f = CursorFilter()
            f.update(.1,.5,1921,1081,50,0)
            for i in range(1,round(.15*fps)+1):
                x,y = f.update(.9,.5,1921,1081,50,i/fps)
            self.assertGreater(x,1900)
            self.assertEqual(y,540)


if __name__ == "__main__":
    unittest.main()
