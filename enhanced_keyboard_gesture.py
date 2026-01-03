#!/usr/bin/env python3
"""
Enhanced GestureWave Virtual Keyboard with MediaPipe Hands
- Improved cursor movement sensitivity
- Visual feedback for cursor position
- Better gesture recognition
"""

import cv2
import mediapipe as mp
import pyautogui
import time

class EnhancedMediaPipeKeyboardDemo:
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
        
        # Enhanced cursor control
        self.prev_x, self.prev_y = None, None
        self.smoothing_factor = 0.3  # Increased for more responsive movement
        self.last_update_time = 0
        self.update_interval = 0.01  # Faster updates (~100 FPS)
        
        # Gesture cooldowns
        self.last_key_time = 0
        self.key_cooldown = 0.5  # Reduced cooldown for better responsiveness
        
        # Sensitivity adjustment
        self.sensitivity = 1.5  # Multiplier for cursor movement
        
        print("[GESTURE WAVE] Enhanced Virtual Keyboard Demo (MediaPipe) Initialized")
        print(f"Screen resolution: {self.screen_width}x{self.screen_height}")
        print(f"Cursor sensitivity: {self.sensitivity}x")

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
        """Enhanced smooth cursor control with fingertip"""
        cx, cy = index_finger
        
        # Apply sensitivity adjustment
        # Center the movement around the middle of the camera frame
        centered_x = cx - 320  # 640/2
        centered_y = cy - 240  # 480/2
        
        # Apply sensitivity
        sensitive_x = centered_x * self.sensitivity
        sensitive_y = centered_y * self.sensitivity
        
        # Map to screen coordinates with center bias
        screen_center_x = self.screen_width // 2
        screen_center_y = self.screen_height // 2
        
        screen_x = int(screen_center_x + sensitive_x)
        screen_y = int(screen_center_y + sensitive_y)
        
        # Clamp values to screen boundaries
        screen_x = max(0, min(self.screen_width - 1, screen_x))
        screen_y = max(0, min(self.screen_height - 1, screen_y))

        if self.prev_x is None or self.prev_y is None:
            self.prev_x, self.prev_y = screen_x, screen_y

        # Apply smoothing
        smooth_x = int(self.prev_x + self.smoothing_factor * (screen_x - self.prev_x))
        smooth_y = int(self.prev_y + self.smoothing_factor * (screen_y - self.prev_y))

        current_time = time.time()
        if current_time - self.last_update_time >= self.update_interval:
            try:
                pyautogui.moveTo(smooth_x, smooth_y)
                print(f"[CURSOR] Camera: ({cx}, {cy}) -> Screen: ({smooth_x}, {smooth_y})")
            except Exception as e:
                print(f"[ERROR] Failed to move cursor: {e}")
            self.last_update_time = current_time

        self.prev_x, self.prev_y = smooth_x, smooth_y

    def detect_gestures(self, landmarks):
        """Detect special gestures for keyboard control"""
        current_time = time.time()
        if current_time - self.last_key_time < self.key_cooldown:
            return None
            
        # Thumb tip (4), Index tip (8), Middle tip (12)
        thumb, index, middle = landmarks[4], landmarks[8], landmarks[12]
        
        # Euclidean distances
        thumb_index_dist = ((thumb[0] - index[0]) ** 2 + (thumb[1] - index[1]) ** 2) ** 0.5
        index_middle_dist = ((index[0] - middle[0]) ** 2 + (index[1] - middle[1]) ** 2) ** 0.5
        
        # Left click (pinch: thumb+index close)
        if thumb_index_dist < 40:
            pyautogui.click(button="left")
            print("[GESTURE] Left Click")
            self.last_key_time = current_time
            return "left_click"
            
        # Right click (index + middle close)
        elif index_middle_dist < 40:
            pyautogui.click(button="right")
            print("[GESTURE] Right Click")
            self.last_key_time = current_time
            return "right_click"
            
        return None

    def run(self):
        if not self.initialize_camera():
            return False
            
        self.running = True
        print("\n[START] Enhanced Virtual Keyboard Demo started!")
        print("Controls:")
        print("  Move index finger to control cursor")
        print("  Pinch (thumb+index) for key press")
        print("  Two-finger tap (index+middle) for space")
        print("  Press 'q' or 'Esc' to quit")
        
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
                
                # Draw a crosshair in the center of the frame
                center_x, center_y = w // 2, h // 2
                cv2.line(frame, (center_x - 20, center_y), (center_x + 20, center_y), (0, 255, 0), 1)
                cv2.line(frame, (center_x, center_y - 20), (center_x, center_y + 20), (0, 255, 0), 1)
                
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
                            
                            # Detect gestures
                            gesture = self.detect_gestures(landmarks)
                                
                # Display instructions
                cv2.putText(
                    frame,
                    "Enhanced Gesture Keyboard - Move finger to control cursor",
                    (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 255),
                    2,
                )
                
                cv2.putText(
                    frame,
                    f"Mode: {'ACTIVE' if self.keyboard_mode else 'INACTIVE'}",
                    (10, 60),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0) if self.keyboard_mode else (0, 0, 255),
                    2,
                )
                
                cv2.putText(
                    frame,
                    "Press 'q' to quit",
                    (10, h - 20),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (255, 255, 255),
                    1,
                )
                
                cv2.imshow("Enhanced GestureWave Virtual Keyboard (MediaPipe)", frame)
                
                key = cv2.waitKey(1) & 0xFF
                if key == ord("q") or key == 27:
                    print("[STOP] Stopping enhanced virtual keyboard demo...")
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
        print("[CLEANUP] Enhanced Virtual Keyboard demo cleanup completed")


if __name__ == "__main__":
    demo = EnhancedMediaPipeKeyboardDemo()
    demo.run()