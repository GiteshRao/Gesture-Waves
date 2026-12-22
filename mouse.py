#!/usr/bin/env python3
"""
GestureWave Demo - Virtual Mouse with MediaPipe Hands
- Cursor control with index fingertip
- Left click with pinch (thumb + index close)
- Right click with 2-finger tap (index + middle close)
"""

import ctypes
import sys
import threading
from cursor_filter import CursorFilter, margin
from math import hypot
from camera_window import CameraWindow
import cv2
import mediapipe as mp
import pyautogui
import time

# Disable pyautogui fail-safe (optional, but be careful!)
pyautogui.FAILSAFE = False


class ClickGuard:
    """Return (freeze pointer, button to press) before any pointer movement."""
    def __init__(self):
        self.armed = False
        self.previous = None
        self.pending = None
        self.until = 0
        self.held = False
        self.released = 0

    def update(self, left, right, now):
        opened = left > .45 and right > .32
        previous = self.previous
        self.previous = left, right
        if not self.armed:
            if opened:
                self.armed = True
                if self.held:
                    self.released = now + .09
                self.held = False
            return self.held or now < self.released, None

        # Use separate press and release thresholds to avoid repeated clicks.
        button = "left" if left < .30 else "right" if right < .20 else None
        if button:
            self.held = True
            self.armed = False
            self.pending = None
            return True, button

        if self.pending is not None:
            gap = self.previous[self.pending]
            if now >= self.until or gap > self.start_gap - .025:
                self.pending = None
        if self.pending is None:
            # Lock on the approach, before the index tip shifts onto the thumb.
            for i, limit, closing in ((0, .85, .075), (1, .52, .055)):
                if self.previous[i] < limit and previous[i] - self.previous[i] >= closing:
                    self.pending = i
                    self.start_gap = previous[i]
                    self.until = now + .32
                    break
        return self.pending is not None or now < self.released, None


class MediaPipeMouseDemo:
    def __init__(self):
        self.cap = None
        self.running = False
        self.mouse_mode = True
        self.screen_width, self.screen_height = pyautogui.size()

        # MediaPipe setup
        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            max_num_hands=1, min_detection_confidence=0.7, min_tracking_confidence=0.7
        )
        self.mp_draw = mp.solutions.drawing_utils

        # Smoothing
        self.cursor = CursorFilter()
        self.speed = 50
        self.overlay = None
        self.guard = ClickGuard()
        self.feedback = ""

        # Gesture cooldowns
        self.last_click_time = 0
        self.click_cooldown = 0.25

        print("[GESTURE WAVE] Demo (MediaPipe) Initialized")
        print(f"Screen resolution: {self.screen_width}x{self.screen_height}")

    def initialize_camera(self):
        self.cap = cv2.VideoCapture(0)
        if not self.cap.isOpened():
            print("[ERROR] Could not open camera")
            return False

        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        self.cap.set(cv2.CAP_PROP_FPS, 30)

        print("[SUCCESS] Camera initialized successfully")
        return True

    def fingers_position(self, hand_landmarks, frame_w, frame_h):
        """Extract fingertip coordinates"""
        landmarks = []
        for id, lm in enumerate(hand_landmarks.landmark):
            cx, cy = int(lm.x * frame_w), int(lm.y * frame_h)
            landmarks.append((cx, cy))
        return landmarks

    def receive_speed(self):
        for line in sys.stdin:
            if line.strip().isdigit() and 0 <= int(line) <= 100:
                self.speed = int(line)
        self.running = False

    def control_mouse(self, finger, speed):
        x, y = self.cursor.update(finger.x, finger.y, self.screen_width,
                                  self.screen_height, speed, time.monotonic())
        pyautogui.moveTo(x, y, _pause=False)

    def control_clicks(self, landmarks):
        def gap(a,b):
            return hypot(landmarks[a][0]-landmarks[b][0],landmarks[a][1]-landmarks[b][1])
        span = max(1, gap(5,17), .85*gap(0,9))
        left, right = gap(4,8)/span, gap(8,12)/span
        now = time.monotonic()
        freeze, button = self.guard.update(left, right, now)
        if button:
            if now-self.last_click_time >= self.click_cooldown:
                pyautogui.click(button=button, _pause=False)
                self.feedback = button.title()+" click"
                self.last_click_time = now
        return freeze

    def run(self):
        if not self.initialize_camera():
            return False

        self.running = True
        if "--managed" in sys.argv:
            threading.Thread(target=self.receive_speed, daemon=True).start()
        print("\n[START] Demo started! Move your index finger to control the mouse.")
        print("Controls:")
        print("  Pinch (thumb+index) -> Left click")
        print("  Index+middle close -> Right click")
        user = ctypes.windll.user32
        user.GetForegroundWindow.restype = ctypes.c_void_p
        f8 = False
        try:
            self.overlay = CameraWindow(user)
            self.overlay.mouse_mode(True)
            while self.running:
                ret, frame = self.cap.read()
                if not ret:
                    print("[ERROR] Failed to read frame")
                    break

                frame = cv2.flip(frame, 1)
                h, w, _ = frame.shape
                rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                results = self.hands.process(rgb_frame)

                if user.GetAsyncKeyState(0x78) & 0x8000:
                    break
                pressed = bool(user.GetAsyncKeyState(0x77) & 0x8000)
                if pressed and not f8:
                    self.mouse_mode = not self.mouse_mode
                    self.overlay.mouse_mode(self.mouse_mode)
                    self.cursor = CursorFilter()
                    self.guard = ClickGuard()
                f8 = pressed
                status = "Show your hand"
                speed = self.speed
                if results.multi_hand_landmarks:
                    hand = results.multi_hand_landmarks[0]
                    self.mp_draw.draw_landmarks(frame, hand, self.mp_hands.HAND_CONNECTIONS)
                    landmarks = self.fingers_position(hand,w,h)
                    cv2.circle(frame, landmarks[8], 10, (195,245,50), -1)
                    if self.mouse_mode:
                        locked = self.control_clicks(landmarks)
                        if not locked:
                            self.control_mouse(hand.landmark[8], speed)
                        status = "Aim locked" if locked else "Tracking"
                        if time.monotonic()-self.last_click_time < .45:
                            status = self.feedback
                else:
                    self.cursor = CursorFilter()
                    self.guard = ClickGuard()
                if not self.mouse_mode:
                    status = "Paused"
                mx, my = round(w*margin(speed)), round(h*margin(speed))
                cv2.rectangle(frame,(mx,my),(w-mx,h-my),(200,200,200),1)
                self.overlay.render(cv2, cv2.resize(frame,(288,216)), f"Mouse {speed}%  |  {status}")

        except KeyboardInterrupt:
            print("\n[INTERRUPT] Demo interrupted")
        finally:
            self.cleanup()

        return True

    def cleanup(self):
        self.running = False
        if self.cap:
            self.cap.release()
        self.hands.close()
        if self.overlay:
            self.overlay.root.destroy()
        print("[CLEANUP] Demo cleanup completed")


if __name__ == "__main__":
    demo = MediaPipeMouseDemo()
    demo.run()
