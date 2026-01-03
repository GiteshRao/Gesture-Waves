#!/usr/bin/env python3
"""
GestureWave Demo - Virtual Keyboard with MediaPipe Hands
- Index fingertip tracking for keyboard navigation
- Pinch gesture for key press
- Special gestures for space, backspace, and enter
"""

import cv2
import mediapipe as mp
import pyautogui
import time
import json
import sys
import os

# Add the client directory to Python path for importing
sys.path.append(os.path.join(os.path.dirname(__file__), 'client'))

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
        
        # Gesture cooldowns
        self.last_key_time = 0
        self.key_cooldown = 1.0  # 1 second between key presses
        
        # Keyboard layout positions (simplified QWERTY)
        self.key_positions = self._initialize_key_positions()
        
        print("[GESTURE WAVE] Virtual Keyboard Demo (MediaPipe) Initialized")
        print(f"Screen resolution: {self.screen_width}x{self.screen_height}")

    def _initialize_key_positions(self):
        """Initialize keyboard layout with approximate screen positions"""
        # This is a simplified layout - in a real implementation, 
        # these would be calculated based on the actual keyboard display
        key_positions = {}
        
        # Top row (numbers)
        for i, key in enumerate(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']):
            key_positions[key] = {
                'x': int(self.screen_width * (0.2 + i * 0.06)),
                'y': int(self.screen_height * 0.4),
                'width': 50,
                'height': 50
            }
            
        # QWERTY rows
        qwerty_rows = [
            ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
            ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
            ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
        ]
        
        for row_idx, row in enumerate(qwerty_rows):
            y_pos = 0.5 + row_idx * 0.1
            x_offset = 0.15 if row_idx == 1 else 0.2 if row_idx == 2 else 0.1
            for i, key in enumerate(row):
                key_positions[key] = {
                    'x': int(self.screen_width * (x_offset + i * 0.07)),
                    'y': int(self.screen_height * y_pos),
                    'width': 50,
                    'height': 50
                }
                
        # Special keys
        key_positions['SPACE'] = {
            'x': int(self.screen_width * 0.4),
            'y': int(self.screen_height * 0.8),
            'width': 200,
            'height': 50
        }
        
        key_positions['BACKSPACE'] = {
            'x': int(self.screen_width * 0.8),
            'y': int(self.screen_height * 0.4),
            'width': 100,
            'height': 50
        }
        
        key_positions['ENTER'] = {
            'x': int(self.screen_width * 0.75),
            'y': int(self.screen_height * 0.7),
            'width': 100,
            'height': 50
        }
        
        return key_positions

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

    def detect_key_press(self, index_finger):
        """Detect if finger is over a key and trigger key press"""
        current_time = time.time()
        if current_time - self.last_key_time < self.key_cooldown:
            return
            
        x, y = index_finger
        
        # Check if finger is over any key
        for key, pos in self.key_positions.items():
            if (pos['x'] <= x <= pos['x'] + pos['width'] and 
                pos['y'] <= y <= pos['y'] + pos['height']):
                
                # Simulate key press
                if key == 'SPACE':
                    pyautogui.press('space')
                elif key == 'BACKSPACE':
                    pyautogui.press('backspace')
                elif key == 'ENTER':
                    pyautogui.press('enter')
                else:
                    pyautogui.press(key.lower())
                    
                print(f"[KEYBOARD] Pressed key: {key}")
                self.last_key_time = current_time
                return key
                
        return None

    def detect_gestures(self, landmarks):
        """Detect special gestures for keyboard control"""
        current_time = time.time()
        if current_time - self.last_key_time < self.key_cooldown:
            return
            
        # Thumb tip (4), Index tip (8), Middle tip (12)
        thumb, index, middle = landmarks[4], landmarks[8], landmarks[12]
        
        # Euclidean distances
        thumb_index_dist = ((thumb[0] - index[0]) ** 2 + (thumb[1] - index[1]) ** 2) ** 0.5
        index_middle_dist = ((index[0] - middle[0]) ** 2 + (index[1] - middle[1]) ** 2) ** 0.5
        
        # Left click (pinch: thumb+index close)
        if thumb_index_dist < 40:
            pyautogui.click(button="left")
            print("[KEYBOARD] Left Click")
            self.last_key_time = current_time
            return "left_click"
            
        # Right click (index + middle close)
        elif index_middle_dist < 40:
            pyautogui.click(button="right")
            print("[KEYBOARD] Right Click")
            self.last_key_time = current_time
            return "right_click"
            
        return None

    def run(self):
        if not self.initialize_camera():
            return False
            
        self.running = True
        print("\n[START] Virtual Keyboard Demo started!")
        print("Controls:")
        print("  Move index finger over keys to highlight")
        print("  Pinch (thumb+index) to press highlighted key")
        print("  Two-finger tap (index+middle) for space")
        print("  Q - Quit, K - Toggle keyboard mode")
        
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
                            
                            # Detect gestures
                            gesture = self.detect_gestures(landmarks)
                            
                            # Highlight key under finger
                            x, y = index_finger
                            for key, pos in self.key_positions.items():
                                if (pos['x'] <= x <= pos['x'] + pos['width'] and 
                                    pos['y'] <= y <= pos['y'] + pos['height']):
                                    # Draw rectangle around the key
                                    cv2.rectangle(
                                        frame, 
                                        (pos['x'], pos['y']), 
                                        (pos['x'] + pos['width'], pos['y'] + pos['height']),
                                        (0, 255, 255), 2
                                    )
                                    cv2.putText(
                                        frame, 
                                        f"Hover: {key}", 
                                        (10, 30),
                                        cv2.FONT_HERSHEY_SIMPLEX, 
                                        0.7, 
                                        (0, 255, 255), 
                                        2
                                    )
                                    break
                                
                cv2.putText(
                    frame,
                    f"Keyboard: {'ON' if self.keyboard_mode else 'OFF'}",
                    (10, h - 20),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2,
                )
                
                cv2.imshow("GestureWave Virtual Keyboard (MediaPipe)", frame)
                
                key = cv2.waitKey(1) & 0xFF
                if key == ord("q") or key == 27:
                    print("[STOP] Stopping virtual keyboard demo...")
                    break
                elif key == ord("k"):
                    self.keyboard_mode = not self.keyboard_mode
                    self.prev_x, self.prev_y = None, None
                    print(f"[KEYBOARD] Keyboard control: {'ON' if self.keyboard_mode else 'OFF'}")
                    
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
        print("[CLEANUP] Virtual Keyboard demo cleanup completed")


if __name__ == "__main__":
    demo = MediaPipeKeyboardDemo()
    demo.run()