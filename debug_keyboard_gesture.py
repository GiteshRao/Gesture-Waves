#!/usr/bin/env python3
"""
Debug version of GestureWave Virtual Keyboard with MediaPipe Hands
This version prints out cursor coordinates for debugging
"""

import cv2
import mediapipe as mp
import pyautogui
import time

class MediaPipeKeyboardDemo:
    def __init__(self):
        self.cap = None
        self.running = False
        self.keyboard_mode = True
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
        
        print("[DEBUG] Screen resolution:", self.screen_width, "x", self.screen_height)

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

    def control_cursor(self, index_finger):
        """Smooth cursor control with fingertip"""
        cx, cy = index_finger
        # Map camera coordinates (0-640, 0-480) to screen coordinates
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
                print(f"[DEBUG] Camera: ({cx}, {cy}) -> Screen: ({smooth_x}, {smooth_y})")
            except Exception as e:
                print(f"[ERROR] Failed to move cursor: {e}")
            self.last_update_time = current_time

        self.prev_x, self.prev_y = smooth_x, smooth_y

    def run(self):
        if not self.initialize_camera():
            return False
            
        self.running = True
        print("\n[START] Debug Virtual Keyboard Demo started!")
        print("Move your index finger to see cursor movement")
        print("Press 'q' or 'Esc' to quit")
        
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
                        index_finger = landmarks[8]  # Index fingertip
                        
                        # Draw a circle at the index fingertip
                        cv2.circle(frame, index_finger, 10, (0, 255, 0), -1)
                        
                        if self.keyboard_mode:
                            # Control cursor with index finger
                            self.control_cursor(index_finger)
                                
                cv2.putText(
                    frame,
                    f"Keyboard: {'ON' if self.keyboard_mode else 'OFF'}",
                    (10, h - 20),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2,
                )
                
                cv2.imshow("Debug GestureWave Virtual Keyboard (MediaPipe)", frame)
                
                key = cv2.waitKey(1) & 0xFF
                if key == ord("q") or key == 27:
                    print("[STOP] Stopping debug virtual keyboard demo...")
                    break
                    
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
        print("[CLEANUP] Debug Virtual Keyboard demo cleanup completed")


if __name__ == "__main__":
    demo = MediaPipeKeyboardDemo()
    demo.run()