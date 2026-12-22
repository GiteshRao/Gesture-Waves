#!/usr/bin/env python3
"""
GestureWave - Presentation Mode with MediaPipe Hands
- Swipe right (index fingertip moves left-to-right) -> next slide
- Swipe left  (index fingertip moves right-to-left) -> previous slide
- Open hand (index/middle/ring/pinky up) held briefly -> stop / exit presentation

Slide navigation is sent as the Right/Left arrow keys and stopping sends Escape,
so it works with any slideshow app (PowerPoint, Google Slides, Keynote, ...).
"""

import cv2
import mediapipe as mp
import pyautogui
import time
from collections import deque

# Disable pyautogui fail-safe so slide navigation is never blocked mid-swipe.
pyautogui.FAILSAFE = False


class PresentationGestureDemo:
    # Swipe tuning
    SWIPE_WINDOW = 0.5        # seconds of motion history to consider
    SWIPE_MIN_DISTANCE = 120  # pixels in the 640px-wide frame
    SWIPE_COOLDOWN = 1.0      # seconds between accepted swipes

    # Stop gesture tuning
    STOP_HOLD_TIME = 1.0      # seconds the open hand must be held
    STOP_COOLDOWN = 2.0       # seconds before another stop can fire

    def __init__(self):
        self.cap = None
        self.running = False
        self.screen_width, self.screen_height = pyautogui.size()

        # MediaPipe setup
        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            max_num_hands=1, min_detection_confidence=0.7, min_tracking_confidence=0.7
        )
        self.mp_draw = mp.solutions.drawing_utils

        # Swipe tracking: recent (timestamp, x) samples of the index fingertip
        self.motion_history = deque()

        self.last_swipe_time = 0
        self.last_stop_time = 0
        self.palm_start_time = 0
        self.last_gesture_label = ""

        print("[GESTURE WAVE] Presentation Mode (MediaPipe) Initialized")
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
        for lm in hand_landmarks.landmark:
            cx, cy = int(lm.x * frame_w), int(lm.y * frame_h)
            landmarks.append((cx, cy))
        return landmarks

    def is_open_hand(self, landmarks):
        """True when index/middle/ring/pinky are all extended (a 'stop' palm)."""
        tips = (8, 12, 16, 20)
        pips = (6, 10, 14, 18)
        return all(landmarks[tip][1] < landmarks[pip][1] for tip, pip in zip(tips, pips))

    def detect_swipe(self, x, now):
        """Track fingertip motion and fire a swipe once it is far/fast enough."""
        self.motion_history.append((now, x))
        while self.motion_history and now - self.motion_history[0][0] > self.SWIPE_WINDOW:
            self.motion_history.popleft()

        if now - self.last_swipe_time < self.SWIPE_COOLDOWN:
            return None
        if len(self.motion_history) < 2:
            return None

        dx = x - self.motion_history[0][1]
        if abs(dx) < self.SWIPE_MIN_DISTANCE:
            return None

        self.motion_history.clear()
        self.last_swipe_time = now

        if dx > 0:
            pyautogui.press("right")
            print("[PRESENTATION] Swipe right -> Next slide")
            return "next"

        pyautogui.press("left")
        print("[PRESENTATION] Swipe left -> Previous slide")
        return "previous"

    def detect_stop(self, landmarks, now):
        """Fire stop/exit once an open hand is held long enough."""
        if now - self.last_stop_time < self.STOP_COOLDOWN:
            self.palm_start_time = 0
            return None

        if not self.is_open_hand(landmarks):
            self.palm_start_time = 0
            return None

        if self.palm_start_time == 0:
            self.palm_start_time = now
            return None

        if now - self.palm_start_time >= self.STOP_HOLD_TIME:
            pyautogui.press("esc")
            print("[PRESENTATION] Open hand held -> Stop / exit presentation")
            self.palm_start_time = 0
            self.last_stop_time = now
            return "stop"

        return None

    def draw_hud(self, frame, w, h, swiping=False):
        instructions = [
            "Swipe right: next slide",
            "Swipe left: previous slide",
            "Open hand (hold): stop / exit",
            "Q: quit",
        ]
        for i, line in enumerate(instructions):
            cv2.putText(
                frame, line, (10, 30 + i * 26),
                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2,
            )

        if self.last_gesture_label:
            cv2.putText(
                frame, f"Last action: {self.last_gesture_label}",
                (10, h - 20), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2,
            )

        if swiping:
            cv2.putText(
                frame, "SWIPE", (w // 2 - 50, h // 2),
                cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 255, 255), 3,
            )

    def run(self):
        if not self.initialize_camera():
            return False

        self.running = True
        print("\n[START] Presentation Mode started!")
        print("Controls:")
        print("  Swipe right -> next slide")
        print("  Swipe left  -> previous slide")
        print("  Hold an open hand -> stop / exit presentation")
        print("  Q - Quit")

        try:
            while self.running:
                ret, frame = self.cap.read()
                if not ret:
                    print("[ERROR] Failed to read frame")
                    break

                frame = cv2.flip(frame, 1)
                h, w, _ = frame.shape
                rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                results = self.hands.process(rgb_frame)

                now = time.time()
                swiping = False

                if results.multi_hand_landmarks:
                    for hand_landmarks in results.multi_hand_landmarks:
                        self.mp_draw.draw_landmarks(
                            frame, hand_landmarks, self.mp_hands.HAND_CONNECTIONS
                        )
                        landmarks = self.fingers_position(hand_landmarks, w, h)
                        index_tip = landmarks[8]
                        cv2.circle(frame, index_tip, 10, (255, 0, 0), -1)

                        # Palm-based stop has priority and freezes swipe tracking.
                        if self.detect_stop(landmarks, now):
                            self.last_gesture_label = "STOP / EXIT"
                            self.motion_history.clear()
                            cv2.putText(
                                frame, "STOP", (w // 2 - 70, h // 2),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.4, (0, 0, 255), 4,
                            )
                            continue

                        swipe = self.detect_swipe(index_tip[0], now)
                        if swipe:
                            self.last_gesture_label = "NEXT" if swipe == "next" else "PREVIOUS"
                            swiping = True
                else:
                    self.palm_start_time = 0
                    self.motion_history.clear()

                self.draw_hud(frame, w, h, swiping)
                cv2.imshow("GestureWave Presentation Mode (MediaPipe)", frame)

                key = cv2.waitKey(1) & 0xFF
                if key == ord("q") or key == 27:
                    print("[STOP] Stopping presentation mode...")
                    break

        except KeyboardInterrupt:
            print("\n[INTERRUPT] Presentation mode interrupted")
        finally:
            self.cleanup()

        return True

    def cleanup(self):
        self.running = False
        if self.cap:
            self.cap.release()
        cv2.destroyAllWindows()
        print("[CLEANUP] Presentation mode cleanup completed")


if __name__ == "__main__":
    demo = PresentationGestureDemo()
    demo.run()
