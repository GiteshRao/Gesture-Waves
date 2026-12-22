import unittest
from unittest.mock import patch
from mouse import ClickGuard, MediaPipeMouseDemo


class ClickTests(unittest.TestCase):
    def test_lock_before_contact_until_release(self):
        for i,button in enumerate(("left","right")):
            guard = ClickGuard()
            output = []
            for n,gap in enumerate((.80,.49,.32,.15,.15,.15,.80,.80)):
                gaps = [.80,.80]
                gaps[i] = gap
                output.append(guard.update(*gaps,n*.1))
            self.assertEqual([b for _,b in output if b],[button])
            self.assertEqual([locked for locked,_ in output],[False]+[True]*6+[False])

    def test_cancelled_pinch(self):
        guard = ClickGuard()
        guard.update(.90,.60,1)
        self.assertEqual(guard.update(.55,.60,1.05),(True,None))
        self.assertEqual(guard.update(.90,.60,1.10),(False,None))

    def test_no_click_until_open(self):
        guard = ClickGuard()
        self.assertEqual(guard.update(.10,.60,1)[1],None)

    @patch("mouse.pyautogui.click")
    def test_held_pinch_only_clicks_once(self,click):
        mouse = MediaPipeMouseDemo.__new__(MediaPipeMouseDemo)
        mouse.guard = ClickGuard()
        mouse.last_click_time = 0
        mouse.click_cooldown = .25
        points = [(0,0)]*21
        points[17],points[8],points[12]=(100,0),(100,100),(150,100)
        self.assertFalse(mouse.control_clicks(points))
        points[4]=(160,100)
        self.assertTrue(mouse.control_clicks(points))
        points[4]=points[8]
        self.assertTrue(mouse.control_clicks(points))
        mouse.last_click_time=0
        self.assertTrue(mouse.control_clicks(points))
        click.assert_called_once_with(button="left",_pause=False)
