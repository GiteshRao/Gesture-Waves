#!/usr/bin/env python3
"""
GestureWave Demo - Virtual Mouse with MediaPipe Hands
- Cursor control with index fingertip
- Left click with pinch (thumb + index close)
- Right click with 2-finger tap (index + middle close)
"""

import cv2
import mediapipe as mp
import pyautogui
import time

# Disable pyautogui fail-safe (optional, but be careful!)
pyautogui.FAILSAFE = False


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
        self.prev_x, self.prev_y = None, None
        self.smoothing_factor = 0.2
        self.last_update_time = 0
        self.update_interval = 0.02  # ~50 FPS

        # Gesture cooldowns
        self.last_click_time = 0
        self.click_cooldown = 0.5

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

    def control_mouse(self, index_finger):
        """Smooth mouse control with fingertip"""
        cx, cy = index_finger
        screen_x = int((cx / 640) * self.screen_width)
        screen_y = int((cy / 480) * self.screen_height)

        if self.prev_x is None or self.prev_y is None:
            self.prev_x, self.prev_y = screen_x, screen_y

        smooth_x = int(self.prev_x + self.smoothing_factor * (screen_x - self.prev_x))
        smooth_y = int(self.prev_y + self.smoothing_factor * (screen_y - self.prev_y))

        current_time = time.time()
        if current_time - self.last_update_time >= self.update_interval:
            try:
                pyautogui.moveTo(smooth_x, smooth_y)
            except:
                pass
            self.last_update_time = current_time

        self.prev_x, self.prev_y = smooth_x, smooth_y

    def control_clicks(self, landmarks):
        """Detect pinch & gestures"""
        current_time = time.time()
        if current_time - self.last_click_time < self.click_cooldown:
            return

        # Thumb tip (4), Index tip (8), Middle tip (12)
        thumb, index, middle = landmarks[4], landmarks[8], landmarks[12]

        # Euclidean distances
        thumb_index_dist = ((thumb[0] - index[0]) ** 2 + (thumb[1] - index[1]) ** 2) ** 0.5
        index_middle_dist = ((index[0] - middle[0]) ** 2 + (index[1] - middle[1]) ** 2) ** 0.5

        # Left click (pinch: thumb+index close)
        if thumb_index_dist < 40:
            pyautogui.click(button="left")
            print("[MOUSE] Left Click")
            self.last_click_time = current_time

        # Right click (index + middle close)
        elif index_middle_dist < 40:
            pyautogui.click(button="right")
            print("[MOUSE] Right Click")
            self.last_click_time = current_time

    def run(self):
        if not self.initialize_camera():
            return False

        self.running = True
        print("\n[START] Demo started! Move your index finger to control the mouse.")
        print("Controls:")
        print("  Pinch (thumb+index) -> Left click")
        print("  Index+middle close -> Right click")
        print("  Q - Quit, M - Toggle mouse mode")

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

                if results.multi_hand_landmarks:
                    for hand_landmarks in results.multi_hand_landmarks:
                        self.mp_draw.draw_landmarks(
                            frame, hand_landmarks, self.mp_hands.HAND_CONNECTIONS
                        )

                        landmarks = self.fingers_position(hand_landmarks, w, h)
                        index_finger = landmarks[8]

                        if self.mouse_mode:
                            self.control_mouse(index_finger)
                            self.control_clicks(landmarks)

                cv2.putText(
                    frame,
                    f"Mouse: {'ON' if self.mouse_mode else 'OFF'}",
                    (10, h - 20),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2,
                )

                cv2.imshow("GestureWave (MediaPipe)", frame)

                key = cv2.waitKey(1) & 0xFF
                if key == ord("q") or key == 27:
                    print("[STOP] Stopping demo...")
                    break
                elif key == ord("m"):
                    self.mouse_mode = not self.mouse_mode
                    self.prev_x, self.prev_y = None, None
                    print(f"[MOUSE] Mouse control: {'ON' if self.mouse_mode else 'OFF'}")

        except KeyboardInterrupt:
            print("\n[INTERRUPT] Demo interrupted")
        finally:
            self.cleanup()

        return True

    def cleanup(self):
        self.running = False
        if self.cap:
            self.cap.release()
        cv2.destroyAllWindows()
        print("[CLEANUP] Demo cleanup completed")


if __name__ == "__main__":
    demo = MediaPipeMouseDemo()
    demo.run()