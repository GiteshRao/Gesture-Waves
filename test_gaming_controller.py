import unittest
from types import SimpleNamespace
from gaming_controller import Gestures, PalmTracker, measure_hand, capture_latest, game_active
from queue import Queue
from threading import Event
from unittest.mock import Mock

CENTER = (.5, .5)


class GamingTests(unittest.TestCase):
    def test_short_jump_and_brisk_return(self):
        for level in (50, 60, 100):
            d = Gestures(True, level)
            ys = [.60, .573, .547, .48, .60, .61, .60]
            moves = [d.update((.35,y),1,i/30) for i,y in enumerate(ys)]
            self.assertEqual(moves,[None,None,"up",None,None,None,None])

    def test_jump_then_intentional_roll_past_start(self):
        d = Gestures(True)
        moves = [d.update((.42,y),1,i*.05) for i,y in enumerate([.6,.544,.60,.69])]
        self.assertEqual(moves,[None,"up",None,"down"])

    def test_short_jump_rejects_drift_and_diagonals(self):
        for point, delay in [((.5,.446),.13), ((.545,.445),.05), ((.5,.47),.03)]:
            d = Gestures(True)
            d.update(CENTER,1,0)
            self.assertIsNone(d.update(point,1,delay))

    def test_short_roll_and_brisk_lift(self):
        for level in (50, 100):
            d = Gestures(True, level)
            # A short flick, follow-through, and a fast return to rest.
            ys = [.60, .627, .653, .72, .60, .59, .60]
            moves = [d.update((.35,y),1,i/30) for i,y in enumerate(ys)]
            self.assertEqual(moves,[None,None,"down",None,None,None,None])

    def test_short_roll_does_not_accept_drift_or_diagonal(self):
        for point, delay in [((.5,.554),.13), ((.545,.555),.05), ((.5,.53),.03)]:
            d = Gestures(True)
            d.update(CENTER,1,0)
            self.assertIsNone(d.update(point,1,delay))

    def test_short_roll_then_explicit_jump_past_start(self):
        d = Gestures(True)
        moves = [d.update((.42,y),1,i*.05) for i,y in enumerate([.6,.656,.60,.51])]
        self.assertEqual(moves,[None,"down",None,"up"])

    def test_flow_in_all_directions_and_return(self):
        import cv2
        import numpy as np
        rng = np.random.default_rng(42)
        texture = rng.integers(0, 256, (240,320,3), dtype=np.uint8)
        frame = cv2.GaussianBlur(texture,(7,7),1.5)
        marks = [SimpleNamespace(x=.36+(i%7)*.045,y=.40+(i//7)*.08)
                 for i in range(21)]
        for x,y,key in [(1,0,"right"),(-1,0,"left"),(0,1,"down"),(0,-1,"up")]:
            tracker, detector = PalmTracker(), Gestures(True)
            moves = []
            for i, shift in enumerate([0,10,20,30,20,10,0]):
                now = i*.033
                moved = cv2.warpAffine(frame,np.float32([[1,0,shift*x],[0,1,shift*y]]),(320,240))
                point, ratio = tracker.update(moved,None if i in (2,3) else marks if not shift else
                    [SimpleNamespace(x=m.x+shift*x/320,y=m.y+shift*y/240) for m in marks],now)
                if i in (2,3):
                    self.assertEqual(tracker.source,"flow")
                moves.append(detector.update(point,ratio,now))
            self.assertEqual([m for m in moves if m],[key])

    def test_no_motion_from_missing_evidence(self):
        import numpy as np
        tracker = PalmTracker()
        blank = np.zeros((240,320,3),np.uint8)
        marks = [SimpleNamespace(x=.5,y=.5) for _ in range(21)]
        tracker.update(blank,marks,0)
        self.assertIsNone(tracker.update(blank,None,.05)[0])
        self.assertIsNone(tracker.update(blank,None,.30)[0])

    def test_jump_after_blur_in_recording(self):
        detector = Gestures(True)
        samples = [(0,(.58,.51)),(.14,None),(.31,None),(.42,(.51,.11)),
                   (.55,(.54,.14)),(.69,(.53,.16)),(.83,(.53,.2))]
        self.assertEqual([m for t,p in samples if (m:=detector.update(p,1,t))],["up"])

    def test_independent_swipe_thresholds(self):
        for horizontal, vertical in [(100,0), (0,100)]:
            for axis, level in enumerate((horizontal, vertical)):
                d = Gestures(fast=True, sensitivity=horizontal)
                d.vertical = vertical
                d.update(CENTER, 1, 0)
                p = list(CENTER)
                p[axis] += .063
                self.assertEqual(d.update(p, 1, .04) is not None, level == 100)
                d = Gestures(fast=True, sensitivity=horizontal)
                d.vertical = vertical
                d.update(CENTER, 1, 0)
                p[axis] = .70
                self.assertIsNotNone(d.update(p, 1, .05))
                p[axis] = .595
                self.assertEqual(d.update(p, 1, .14) is not None, level == 100)

    def test_temple_run_focus(self):
        user = Mock()
        for title, expected in [("Temple Run 2 - Play | Poki - Chrome", True),
                                ("Subway Surfers | Poki", False), ("Temple Run 2", False)]:
            user.GetWindowTextW.side_effect = lambda hwnd, buf, length: setattr(buf, "value", title)
            self.assertEqual(game_active(user, 1, "Temple Run 2", ""), expected)

    def test_auto_focus_and_return(self):
        user = Mock()
        for title, expected in [("Subway Surfers | Poki - Chrome", True),
                                ("Other tab - Chrome", False),
                                ("Subway Surfers | Poki - Chrome", True),
                                ("Temple Run - Chrome", True)]:
            user.GetWindowTextW.side_effect = lambda hwnd, buf, length: setattr(buf, "value", title)
            self.assertEqual(game_active(user, 1, False, ""), expected)
            self.assertEqual(game_active(user, 1, "Subway Surfers", ""), "Poki" in title)
            self.assertEqual(game_active(user, 1, False, "Temple"), "Temple" in title)

    def test_live_sensitivity_controls_both_axes(self):
        for axis in (0, 1):
            for level, expected in ((0, False), (50, False), (100, True)):
                d = Gestures(fast=True)
                d.update(CENTER, 1, 0)
                point = list(CENTER)
                point[axis] += .20
                self.assertIsNotNone(d.update(point, 1, .06))
                d.sensitivity = level
                point[axis] -= .105
                self.assertEqual(d.update(point, 1, .15) is not None, expected)

    def test_original_swipe_distance_and_dominant_axis(self):
        for sign, key in ((1,"right"), (-1,"left")):
            d = Gestures(fast=True)
            d.update(CENTER, 1, 0)
            self.assertIsNone(d.update((.5+sign*.06,.54),1,.04))
            self.assertEqual(d.update((.5+sign*.08,.54),1,.07),key)
            d = Gestures(fast=True)
            d.update(CENTER, 1, 0)
            self.assertEqual(d.update((.5+sign*.08,.605),1,.04),"down")

    def test_slow_return_even_at_high_sensitivity(self):
        d = Gestures(fast=True, sensitivity=100)
        samples = [(0,.4),(.05,.56),(.14,.50),(.23,.44),(.32,.4)]
        moves = [d.update((x,.5),1,t) for t,x in samples]
        self.assertEqual([a for a in moves if a],["right"])

    def test_vertical_reversal_vs_relaxed_return(self):
        for sign, first, second in ((-1, "up", "down"), (1, "down", "up")):
            for interval in (.04, .07):
                with self.subTest(first=first, interval=interval):
                    detector = Gestures(fast=True)
                    samples = [(0, 0), (.04, .12), (.08, .23)]
                    samples.extend((.08 + i*interval, offset)
                                   for i, offset in enumerate((.16, .09, .04, 0), 1))
                    moves = [detector.update((.36, .5 + sign*y), 1, t)
                             for t, y in samples]
                    expected = [first, second] if interval == .04 else [first]
                    self.assertEqual([move for move in moves if move], expected)

    def test_fast_lane_reversal_before_crossing_origin(self):
        for sign, expected in ((1, ["right", "left"]), (-1, ["left", "right"])):
            d = Gestures(fast=True)
            trajectory = [(0,0),(.04,.12),(.08,.23),(.12,.16),(.16,.09),(.20,.04)]
            moves = [d.update((.5+sign*x,.4),1,t) for t,x in trajectory]
            self.assertEqual([a for a in moves if a], expected)
            self.assertEqual(moves[4], expected[1])

    def test_same_return_path_at_relaxed_speed(self):
        d = Gestures(fast=True)
        trajectory = [(0,0),(.04,.12),(.08,.23),(.15,.16),(.22,.09),(.29,.04)]
        moves = [d.update((.5+x,.4),1,t) for t,x in trajectory]
        self.assertEqual([a for a in moves if a], ["right"])

    def test_held_lane_change_then_fast_reset(self):
        d = Gestures(fast=True)
        trajectory = [(0,.4),(.06,.58),(.20,.58),(.32,.58),(.38,.4)]
        moves = [d.update((x,.4),1,t) for t,x in trajectory]
        self.assertEqual([a for a in moves if a], ["right"])

    def test_gap_after_key_does_not_repeat_it(self):
        d = Gestures(fast=True)
        samples = [(0,(.63,.51)),(.13,(.54,.47)),(.2,None),(.38,(.30,.5)),(.44,(.33,.51))]
        moves = [d.update(p,1,t) for t,p in samples]
        self.assertEqual([a for a in moves if a],["left"])

    def test_return_is_not_a_second_swipe(self):
        for axis in (0,1):
            for sign in (-1,1):
                d = Gestures(fast=True)
                moves = []
                for i,offset in enumerate([0,.12,.21,.21,.20,.10,0,-.025]):
                    p = [.45,.62]
                    p[axis] += sign*offset
                    moves.append(d.update(p,1,i*.09))
                self.assertEqual(sum(bool(a) for a in moves),1)

    def test_jump_during_return(self):
        d = Gestures(fast=True)
        d.update(CENTER,1,0)
        self.assertEqual(d.update((.74,.5),1,.08),"right")
        self.assertEqual(d.update((.5,.38),1,.19),"up")

    def test_recorded_flick_with_tracking_gap(self):
        d = Gestures(fast=True)
        samples = [(0,(.51,.55)),(.04,None),(.20,None),(.35,(.83,.49)),
                   (.45,(.82,.52)),(.59,(.83,.54)),(.86,(.81,.54)),
                   (1.24,(.79,.55)),(1.37,(.71,.59)),(1.51,(.67,.59))]
        moves = [d.update(p,1,t) for t,p in samples]
        self.assertEqual([a for a in moves if a],["right"])

    def test_overshoot_is_deliberate_reverse(self):
        d = Gestures(fast=True)
        moves = [d.update((x,.6),1,i*.08) for i,x in enumerate([.42,.57,.68,.49,.42,.31])]
        self.assertEqual([a for a in moves if a],["right","left"])

    def test_two_swipes_entirely_off_center(self):
        detector = Gestures(fast=True)
        xs = [.10, .15, .20, .21, .21, .25, .31]
        self.assertEqual([detector.update((x,.78),1,i/30) for i,x in enumerate(xs)],
                         [None,None,"right",None,None,None,"right"])

    def test_one_long_sweep_then_partial_return(self):
        detector = Gestures(fast=True)
        xs = [.1,.2,.3,.4,.5,.6,.7,.8,.67]
        moves = [detector.update((x,.22),1,i/30) for i,x in enumerate(xs)]
        self.assertEqual([a for a in moves if a], ["right"])

    def test_slow_return_and_tracking_loss(self):
        detector = Gestures(fast=True)
        for i in range(30):
            self.assertIsNone(detector.update((.85-i*.01,.3),1,i/30))
        detector.update(None,1,1)
        self.assertIsNone(detector.update((.13,.76),1,1.04))
        self.assertEqual(detector.update((.13,.66),1,1.08), "up")

    def test_off_center_pinch(self):
        detector = Gestures(fast=True)
        self.assertEqual([detector.update((.25,.75),p,i/30) for i,p in enumerate([1,.2,.2,1])],
                         [None,"pinch",None,None])

    def test_fast_combos(self):
        detector = Gestures(fast=True)
        points = [CENTER, (.59,.5), (.60,.39), (.40,.39), (.4,.61)]
        self.assertEqual([detector.update(p,1,i/30) for i,p in enumerate(points)],
                         [None, "right", "up", "left", "down"])

    def test_short_repeat_without_hold_spam(self):
        detector = Gestures(fast=True)
        points = [CENTER, (.59,.5), CENTER, (.59,.5), (.60,.5), (.62,.5)]
        self.assertEqual([detector.update(p,1,i/30) for i,p in enumerate(points)],
                         [None,"right",None,"right",None,None])

    def test_discard_old_frames(self):
        camera, frames, stop = Mock(), Queue(1), Event()
        def read():
            if camera.read.call_count == 10:
                stop.set()
            return True, camera.read.call_count
        camera.read.side_effect = read
        capture_latest(camera, frames, stop)
        self.assertEqual(frames.get_nowait()[1], 10)
        camera.release.assert_called_once()

    def test_lane_change_then_jump_without_centering(self):
        detector = Gestures()
        points = [CENTER, (.65,.5), (.61,.5), (.60,.33), CENTER]
        self.assertEqual([detector.update(p, 1, i*.07) for i,p in enumerate(points)],
                         [None, "right", None, "up", None])

    def test_diagonal_only_fires_once(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertEqual(detector.update((.7,.65), 1, .1), "right")
        self.assertIsNone(detector.update((.7,.65), 1, .3))

    def test_jump_then_lane_change(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertEqual(detector.update((.5,.3), 1, .1), "up")
        self.assertEqual(detector.update((.32,.3), 1, .2), "left")

    def test_directions_and_reset(self):
        for point, expected in [((.2, .5), "left"), ((.8, .5), "right"),
                                ((.5, .2), "up"), ((.5, .8), "down")]:
            with self.subTest(expected=expected):
                detector = Gestures()
                self.assertIsNone(detector.update(point, 1, 0))
                detector.update(CENTER, 1, .1)
                self.assertEqual(detector.update(point, 1, .2), expected)
                self.assertIsNone(detector.update(point, 1, 1))
                self.assertIsNone(detector.update(CENTER, 1, 2))
                self.assertEqual(detector.update(point, 1, 3), expected)

    def test_pinch_requires_release(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertEqual(detector.update(CENTER, .2, .1), "pinch")
        self.assertIsNone(detector.update(CENTER, .2, 1))
        detector.update(CENTER, .8, 2)
        self.assertEqual(detector.update(CENTER, .2, 3), "pinch")

    def test_loss_and_jitter(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertIsNone(detector.update((.54, .48), 1, .1))
        detector.update(None, 1, .2)
        self.assertIsNone(detector.update((.9, .5), 1, .3))

    def test_fast_repeat_and_reversal(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertEqual(detector.update((.60,.5), 1, .08), "right")
        self.assertIsNone(detector.update((.69,.5), 1, .2))
        detector.update(CENTER, 1, .23)
        self.assertEqual(detector.update((.60,.5), 1, .29), "right")
        self.assertEqual(detector.update((.35,.5), 1, .42), "left")

    def test_slow_motion_and_brief_dropout(self):
        detector = Gestures()
        detector.update(CENTER, 1, 0)
        self.assertIsNone(detector.update((.62,.5), 1, .24))
        detector.update(None, 1, .28)
        self.assertEqual(detector.update((.64,.5), 1, .32), "right")

    def test_single_bad_knuckle(self):
        marks = [SimpleNamespace(x=.5, y=.5) for _ in range(21)]
        marks[9].x = .93
        point, _ = measure_hand(marks, 640, 480)
        self.assertEqual(point, CENTER)


if __name__ == "__main__":
    unittest.main()
