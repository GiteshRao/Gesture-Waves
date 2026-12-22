"""Local Windows controller. Only emit short key taps in the armed window."""
from camera_window import CameraWindow
import base64
import ctypes
import json
import sys
import os
import threading
import time
from math import hypot
from statistics import median
from queue import Queue, Empty, Full
from collections import deque


def capture_latest(camera, frames, stop):
    """Drain the webcam while inference runs. Never queue old hand positions."""
    try:
        while not stop.is_set():
            ok, frame = camera.read()
            sample = (time.monotonic(), frame if ok else None)
            try:
                frames.put_nowait(sample)
            except Full:
                try:
                    frames.get_nowait()
                except Empty:
                    pass  # Consumer took the old frame between calls.
                frames.put_nowait(sample)
            if not ok:
                break
    finally:
        camera.release()


def measure_hand(marks, width, height):
    # Anchor on wrist and MCP joints. Bound the influence of moving fingers.
    def axis(values):
        palm = median(values[i] for i in (0, 5, 9, 13, 17))
        return palm + .25 * max(-.06, min(.06, median(values) - palm))

    def length(a, b):
        return hypot((marks[a].x - marks[b].x) * width,
                     (marks[a].y - marks[b].y) * height)

    point = axis([m.x for m in marks]), axis([m.y for m in marks])
    span = max(1, length(5, 17), .85 * length(0, 9))
    return point, length(4, 8) / span


class PalmTracker:
    """Use landmarks as anchors and local optical flow during short dropouts."""
    def __init__(self):
        import cv2
        import numpy as np
        self.cv, self.np = cv2, np
        self.gray = self.point = self.seeds = None
        self.anchor = self.time = -1
        self.velocity = np.zeros(2)
        self.ratio = 1
        self.source = "lost"

    def flow(self, gray, dt):
        cv, np = self.cv, self.np
        size = np.array(gray.shape[::-1], dtype=np.float32)
        seeds = self.seeds
        # Predict where to start the search, never generate a key from
        # extrapolation alone. Verify matches by tracking them backwards.
        guess = seeds + (np.clip(self.velocity * dt, -.10, .10) * size).astype(np.float32)
        params = dict(winSize=(25,25), maxLevel=3)
        dest, ok, error = cv.calcOpticalFlowPyrLK(
            self.gray, gray, seeds, guess, flags=cv.OPTFLOW_USE_INITIAL_FLOW, **params)
        back, valid, _ = cv.calcOpticalFlowPyrLK(gray, self.gray, dest, None, **params)
        good = ((ok.ravel() == 1) & (valid.ravel() == 1) & (error.ravel() < 40)
                & (np.linalg.norm(back-seeds, axis=1) < 3)
                & ((dest >= 0) & (dest < size)).all(axis=1))
        if good.sum() < 5:
            return None
        shifts = (dest-seeds)/size
        center = np.median(shifts[good], axis=0)
        good &= np.linalg.norm(shifts-center, axis=1) < .04
        if good.sum() < max(5, len(seeds)*.35):
            return None
        self.seeds = dest[good].copy()
        return np.clip(self.point + np.median(shifts[good], axis=0), 0, 1)

    def update(self, frame, marks, now):
        cv, np = self.cv, self.np
        gray = cv.cvtColor(frame, cv.COLOR_BGR2GRAY)
        h, w = gray.shape
        dt = now-self.time
        point = None
        if marks is not None:
            point, self.ratio = measure_hand(marks, w, h)
            point = np.asarray(point)
            self.seeds = np.array([(m.x*w, m.y*h) for m in marks], dtype=np.float32)
            self.anchor = now
            self.source = "landmarks"
        elif (self.point is not None and 0 < dt <= .14 and now-self.anchor <= .18
              and self.gray.shape == gray.shape):
            point = self.flow(gray, dt)
            self.source = "flow"
        if point is None:
            self.source = "lost"
        if point is not None and self.point is not None and .005 < dt <= .14:
            self.velocity = .75*(point-self.point)/dt + .25*self.velocity
        else:
            self.velocity.fill(0)
        self.point, self.gray, self.time = point, gray, now
        if point is None:
            return None, 1
        return tuple(map(float, point)), self.ratio


class Gestures:
    def __init__(self, fast=False, sensitivity=50):
        self.sensitivity = sensitivity
        self.vertical = None
        self.fast = fast
        self.reset = .08
        self.path = deque()
        self.stroke = None
        self.returns = [None, None]
        self.gap_start = None
        self.reacquired = -1
        self.candidate = None
        self.last_sent = {}
        self.ready = False
        self.pinched = False
        self.last = -1
        self.seen = -1
        self.origin = None
        self.previous = None
        self.blocked = [0, 0]
        self.started = False

    def update(self, point, pinch, now):
        if self.fast:
            return self.swipe(point, pinch, now)
        if now - self.seen > .15 and (point is None or self.previous is None):
            self.ready = False
            self.pinched = False
            self.origin = None
            self.started = False
            self.blocked = [0, 0]
        if point is None:
            self.previous = None
            return
        self.seen = now
        self.previous = point
        x, y = point
        dx, dy = x - .5, y - .5
        distance = max(abs(dx), abs(dy))
        if pinch > .55:
            self.pinched = False
        if distance <= self.reset and not self.pinched and pinch > .55:
            self.started = True
            if distance <= .045 or self.origin is None or now - self.origin[2] > .16:
                self.origin = (x, y, now)
        if not self.started:
            return
        # Reset each axis separately. Crossing zero also handles reversals
        # where the webcam skipped the center frame.
        for axis, value in enumerate((dx, dy)):
            if abs(value) <= self.reset or value * self.blocked[axis] < 0:
                self.blocked[axis] = 0
        self.ready = not any(self.blocked) and not self.pinched
        if self.pinched or now - self.last < .09:
            return
        quick = (self.origin and now - self.origin[2] <= .16 and
                 max(abs(x - self.origin[0]), abs(y - self.origin[1])) >= .085)
        if pinch < .32 and distance < .09 and self.ready:
            self.pinched = True
            action = "pinch"
        else:
            axis = int(abs(dy) > abs(dx))
            if self.blocked[axis]:
                axis = 1 - axis
            value = (dx, dy)[axis]
            threshold = .095 if quick else .125
            if self.blocked[axis] or abs(value) < threshold:
                return
            self.blocked[axis] = value
            # A diagonal flick is a single move, not two queued key presses.
            other = (dy, dx)[axis]
            if abs(other) > self.reset:
                self.blocked[1-axis] = other
            if axis == 0:
                action = "right" if dx > 0 else "left"
            else:
                action = "down" if dy > 0 else "up"
        self.ready = False
        self.origin = None
        self.last = now
        return action

    def swipe(self, point, pinch, now):
        """Measure short strokes relative to the hand, anywhere in the frame."""
        if point is None and self.path and self.ready:
            self.gap_start = self.path[-1]
        if point is None or now - self.seen > .15:
            self.path.clear()
            self.stroke = None
            self.ready = False
            self.pinched = False
            self.candidate = None
        if now - self.seen > .45:
            self.returns = [None, None]
            self.gap_start = None
        if point is None:
            return
        self.seen = now
        if pinch < .32 or (self.pinched and pinch <= .55):
            self.gap_start = self.candidate = None
            fire = self.ready and not self.pinched
            self.pinched = True
            self.ready = False
            self.path.clear()
            self.stroke = None
            if fire and now - self.last_sent.get("pinch", -1) >= .12:
                self.last_sent["pinch"] = now
                return "pinch"
            return
        self.pinched = False
        self.ready = True
        x, y = point
        # A quick flick can blur the hand out of tracking. Bridge only a
        # short, strongly directional gap with a confirmed landing point.
        if self.gap_start:
            start, gx, gy = self.gap_start
            self.reacquired = now
            self.gap_start = None
            minor, major = sorted((abs(x-gx), abs(y-gy)))
            # Do not reconstruct the tail of an already detected stroke.
            if (now - max(self.last_sent.values(), default=-1) > .45
                    and .07 <= now-start <= .45 and .16 <= major <= .46
                    and minor < major*.35):
                self.candidate = (now, x, y, gx, gy)
        elif self.candidate:
            landed, lx, ly, gx, gy = self.candidate
            self.candidate = None
            if now-landed <= .14 and hypot(x-lx, y-ly) <= .105:
                self.path.clear()
                self.path.append((landed, gx, gy))
        # Keep the launch point per axis, even when the player briefly
        # holds at the end. Ignore travel back along the same path.
        recovering = [False, False]
        for i, guard in enumerate(self.returns):
            if guard is None:
                continue
            origin, direction, fired = guard
            offset = (point[i] - origin) * direction
            if now-fired > 1.35 or offset < -.065:
                self.returns[i] = None
            else:
                recovering[i] = True
        while self.path and now - self.path[0][0] > .14:
            self.path.popleft()
        if not self.path:
            self.stroke = None
            self.path.append((now, x, y))
            return
        t, px, py = self.path[-1]
        if self.stroke:
            # One continuous sweep fires once. A pause or change of direction
            # starts another stroke at the current location.
            axis, sign = self.stroke
            step = (x-px, y-py)
            forward = step[axis] * sign
            if forward > .30 * (now-t) and forward >= abs(step[1-axis]):
                self.path.clear()
                self.path.append((now, x, y))
                return
            self.stroke = None
        self.path.append((now, x, y))
        # Use the most recent qualifying start, so a turn doesn't need to
        # cancel the previous movement before it can register.
        for start, sx, sy in reversed(self.path):
            # Test both axes against the unfiltered motion so a diagonal
            # return cannot become a sharp turn after one axis is suppressed.
            raw = (x-sx, y-sy)
            filtered = list(raw)
            for i, delta in enumerate(raw):
                if not recovering[i] or delta*self.returns[i][1] >= 0:
                    continue
                origin, _, fired = self.returns[i]
                duration = now - start
                travel = abs(delta)
                # Speed in frame widths/heights per second. Keep a distance
                # floor so a single jittery frame cannot qualify on speed alone.
                ease = (self.sensitivity if i == 0 or self.vertical is None else self.vertical) / 100
                cross = abs(raw[1-i])
                sharp_turn = (
                    start >= fired and now - fired <= .23 + .10*ease
                    # A return after tracking loss is not a continuous reversal.
                    and fired >= self.reacquired
                    and 0 < duration <= .07 + .06*ease
                    and travel >= max(.115 + .05*(.5-ease), (1.55 + 1.2*(.5-ease))*duration,
                                      .35 * abs((sx, sy)[i] - origin))
                    and travel >= 2.5 * cross
                )
                # A return to the starting height is a reset in either
                # direction. Keep deliberate mid-stroke reversals possible.
                vertical_reset = i == 1 and (y - origin) * self.returns[i][1] <= .045
                if not sharp_turn or vertical_reset:
                    filtered[i] = 0
            dx, dy = filtered
            axis = int(abs(dy) > abs(dx))
            delta = (dx, dy)[axis]
            level = self.sensitivity if axis == 0 or self.vertical is None else self.vertical
            threshold = .075 * (1.25 - .005 * level)
            # Use raw lateral travel so a filtered lane return cannot
            # masquerade as a short vertical flick.
            if (axis == 1 and abs(delta) >= 2 * abs(raw[0])
                    and 0 < now-start <= .10 and start >= self.reacquired):
                flick_distance = .066 - .00032 * level
                threshold = min(threshold, max(flick_distance, .65 * (now-start)))
            if abs(delta) < threshold:
                continue
            sign = 1 if delta > 0 else -1
            action = (("left", "right"), ("up", "down"))[axis][sign > 0]
            self.stroke = (axis, sign)
            self.path.clear()
            self.path.append((now, x, y))
            if now - self.last_sent.get(action, -1) >= .06:
                self.returns[axis] = ((sx, sy)[axis], sign, now)
                self.last_sent[action] = now
                return action
            return


def report(**fields):
    print(json.dumps(fields), flush=True)


POKI_GAMES = {
    "Subway Surfers": "https://poki.com/en/g/subway-surfers",
    "Temple Run 2": "https://poki.com/en/g/temple-run-2",
}


def game_active(user, window, poki, game_title):
    title = ctypes.create_unicode_buffer(512)
    if not window:
        return False
    user.GetWindowTextW(ctypes.c_void_p(window), title, len(title))
    text = title.value.casefold()
    if poki:
        return text.startswith(poki.casefold()) and "| poki" in text
    if game_title:
        return text.startswith(game_title.casefold())
    return text.startswith(("subway surfers", "temple run"))


def tap(user, key):
    # Chrome distinguishes extended arrow keys from numeric keypad keys.
    special = {"left": 37, "up": 38, "right": 39, "down": 40, "space": 32}
    vk = special[key] if key in special else ord(key.upper())
    flags = 1 if 37 <= vk <= 40 else 0
    scan = user.MapVirtualKeyW(vk, 0)
    user.keybd_event(vk, scan, flags, 0)
    # Release independently so camera processing continues during a tap.
    threading.Timer(.035, user.keybd_event, (vk, scan, flags | 2, 0)).start()


class FloatingPreview(CameraWindow):
    def show(self, cv2, preview, state, poki):
        image = cv2.resize(preview, (288, 216))
        guides = ((.125, (255,255,255)), (.08, (220,100,190)))
        for radius, color in (() if state["fast"] else guides):
            x, y = round(288*radius), round(216*radius)
            cv2.rectangle(image, (144-x,108-y), (144+x,108+y), color, 1)
        if state["point"]:
            x, y = state["point"]
            cv2.circle(image, (round(x*288), round(y*216)), 5, (195, 245, 50), -1)
        if state["tapped"]:
            self.last_key = state["sent"].upper()
            self.until = time.monotonic() + .45
        if not state["armed"]:
            text = f"Open {poki}" if poki else "Waiting for game window"
        elif not state["point"]:
            text = "Show your hand"
        else:
            text = state["hint"]
            if time.monotonic() < self.until:
                text = self.last_key + " · " + text
        self.render(cv2, image, text)


def main(config):
    import cv2
    import mediapipe as mp

    user = ctypes.windll.user32
    user.GetForegroundWindow.restype = ctypes.c_void_p
    practice = config["practice"]
    poki = config.get("poki") if not practice and config.get("poki") in POKI_GAMES else None
    game_title = config.get("gameTitle", "")
    sent = None
    count = 0
    stop = threading.Event()

    levels = (config.get("horizontal", 50), config.get("vertical", 50))

    def monitor():
        nonlocal levels
        try:
            # Apply one complete horizontal/vertical pair per update.
            pair = b""
            while chunk := os.read(sys.stdin.fileno(), 2-len(pair)):
                pair += chunk
                if len(pair) == 2:
                    if max(pair) <= 100:
                        levels = tuple(pair)
                    pair = b""
        finally:
            stop.set()

    threading.Thread(target=monitor, daemon=True).start()
    camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)
    target = None
    fast = config.get("fast", True)
    detector = Gestures(fast)
    tracker = PalmTracker() if fast else None
    frames = Queue(maxsize=1)
    reader = None
    next_preview = 0
    overlay = None
    try:
        if not camera.isOpened():
            report(error="Camera unavailable. Close other camera modes and try again.")
            return
        if not practice and config.get("overlay", True):
            overlay = FloatingPreview(user)
        if poki and not stop.is_set():
            try:
                os.startfile(POKI_GAMES[poki])
            except OSError as exc:
                # Keep the controller available for a manual launch.
                print(f"Could not open Poki: {exc}", file=sys.stderr)
        reader = threading.Thread(target=capture_latest, args=(camera, frames, stop), daemon=True)
        reader.start()
        with mp.solutions.hands.Hands(max_num_hands=1, model_complexity=0 if fast else 1,
                                      min_detection_confidence=.5,
                                      min_tracking_confidence=.5) as hands:
            while not stop.is_set():
                try:
                    _, frame = frames.get(timeout=2)
                except Empty:
                    frame = None
                if frame is None:
                    report(error="Camera disconnected or busy.")
                    return
                if fast and frame.shape[1] > 480:
                    frame = cv2.resize(frame, (480, round(frame.shape[0]*480/frame.shape[1])))
                frame = cv2.flip(frame, 1)
                result = hands.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                if stop.is_set() or user.GetAsyncKeyState(0x78) & 0x8000:
                    return
                window = user.GetForegroundWindow()
                active = window if not practice and game_active(user, window, poki, game_title) else None
                if active != target:
                    target = active
                    detector = Gestures(fast)
                    tracker = PalmTracker() if fast else None
                point, ratio = None, 1
                marks = result.multi_hand_landmarks[0].landmark if result.multi_hand_landmarks else None
                if tracker:
                    point, ratio = tracker.update(frame, marks, time.monotonic())
                elif marks is not None:
                    point, ratio = measure_hand(marks, frame.shape[1], frame.shape[0])
                detector.sensitivity, detector.vertical = levels
                action = detector.update(point, ratio, time.monotonic())
                key = config["keys"].get(action)
                tapped = False
                if (key and target and not stop.is_set() and
                        not any(user.GetAsyncKeyState(k) & 0x8000 for k in (16, 17, 18, 91, 92))
                        and user.GetForegroundWindow() == target
                        and game_active(user, target, poki, game_title)):
                    tap(user, key)
                    tapped = True
                    sent = key
                    count += 1
                hint = "Ready" if detector.ready else "Center hand"
                if fast:
                    hint = "Swipe anywhere"
                    if point and min(point[0], point[1], 1-point[0], 1-point[1]) < .16:
                        hint = "Keep palm in view"
                if detector.pinched:
                    hint = "Open fingers"
                elif detector.blocked[0] and not detector.blocked[1]:
                    hint = "Jump or slide ready"
                elif detector.blocked[1] and not detector.blocked[0]:
                    hint = "Left or right ready"
                state = dict(armed=bool(target), ready=detector.ready, hint=hint, fast=fast,
                             horizontal=detector.sensitivity, vertical=detector.vertical,
                             sent=sent, count=count, tapped=tapped,
                             point=[round(v, 2) for v in point] if point else None,
                             action=action)
                now = time.monotonic()
                if action or now >= next_preview:
                    preview = cv2.resize(frame, (400, 300))
                    if result.multi_hand_landmarks:
                        mp.solutions.drawing_utils.draw_landmarks(
                            preview, result.multi_hand_landmarks[0],
                            mp.solutions.hands.HAND_CONNECTIONS)
                    ok, jpeg = cv2.imencode(".jpg", preview, [cv2.IMWRITE_JPEG_QUALITY, 65])
                    if ok:
                        report(**state, preview=base64.b64encode(jpeg).decode("ascii"))
                    next_preview = now + .065
                    if overlay:
                        overlay.show(cv2, preview, state, poki)
    finally:
        stop.set()
        if reader:
            reader.join(timeout=1)
        else:
            camera.release()
        if overlay:
            overlay.root.destroy()


if __name__ == "__main__":
    try:
        main(json.loads(sys.argv[1]))
    except Exception as exc:
        report(error=f"Controller stopped ({type(exc).__name__}). Check camera and Python setup.")
        raise

