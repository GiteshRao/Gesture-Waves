#!/usr/bin/env python3
"""
GestureWave Demo - Virtual Mouse with OpenCV and PyAutoGUI
- Cursor control with color-based tracking
- Left click with specific gesture
- Right click with another gesture
"""

import cv2
import numpy as np
import pyautogui
import time
import sys

# Disable pyautogui fail-safe (optional, but be careful!)
pyautogui.FAILSAFE = False

class GestureMouseDemo:
    def __init__(self):
        self.cap = None
        self.running = False
        self.mouse_mode = True
        self.screen_width, self.screen_height = pyautogui.size()
        
        # Color range for tracking (in HSV) - Blue color
        self.lower_color = np.array([100, 100, 50], np.uint8)
        self.upper_color = np.array([130, 255, 255], np.uint8)
        
        # Smoothing
        self.prev_x, self.prev_y = None, None
        self.smoothing_factor = 0.3
        self.last_update_time = 0
        self.update_interval = 0.03  # ~30 FPS
        
        # Gesture cooldowns
        self.last_click_time = 0
        self.click_cooldown = 1.0
        
        # Minimum contour area for detection
        self.min_area = 1000
        
        print("[GESTURE WAVE] Demo (OpenCV) Initialized")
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

    def find_color_object(self, frame):
        """Find the colored object in the frame"""
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        mask = cv2.inRange(hsv, self.lower_color, self.upper_color)
        
        # Apply morphological transformations to remove noise
        kernel = np.ones((7, 7), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        
        # Find contours
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        if contours:
            # Find the largest contour
            largest_contour = max(contours, key=cv2.contourArea)
            
            # Check if contour is large enough
            if cv2.contourArea(largest_contour) > self.min_area:
                # Get the centroid of the largest contour
                M = cv2.moments(largest_contour)
                if M["m00"] != 0:
                    cx = int(M["m10"] / M["m00"])
                    cy = int(M["m01"] / M["m00"])
                    return (cx, cy), largest_contour
        
        return None, None

    def control_mouse(self, position):
        """Smooth mouse control with position"""
        cx, cy = position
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

    def detect_gestures(self, frame, position, contour):
        """Detect gestures for clicks"""
        current_time = time.time()
        if current_time - self.last_click_time < self.click_cooldown:
            return
            
        # Area-based click detection
        if contour is not None:
            area = cv2.contourArea(contour)
            
            # Left click - small area (fist or small object)
            if 1000 <= area < 5000:
                pyautogui.click(button="left")
                print("[MOUSE] Left Click")
                self.last_click_time = current_time
                
            # Right click - large area (open hand or large object)
            elif area >= 15000:
                pyautogui.click(button="right")
                print("[MOUSE] Right Click")
                self.last_click_time = current_time

    def run(self):
        if not self.initialize_camera():
            return False
            
        self.running = True
        print("\n[START] Demo started! Show a BLUE object to control the mouse.")
        print("Controls:")
        print("  Small blue object (1000-5000 px) -> Left click")
        print("  Large blue object (15000+ px) -> Right click")
        print("  Q - Quit, M - Toggle mouse mode")
        
        try:
            while self.running:
                ret, frame = self.cap.read()
                if not ret:
                    print("[ERROR] Failed to read frame")
                    break
                    
                frame = cv2.flip(frame, 1)
                h, w, _ = frame.shape
                
                # Find the colored object
                position, contour = self.find_color_object(frame)
                
                if position and self.mouse_mode:
                    # Draw a circle around the object
                    cv2.circle(frame, position, 20, (0, 255, 0), 2)
                    
                    # Draw contour
                    if contour is not None:
                        cv2.drawContours(frame, [contour], -1, (255, 0, 0), 2)
                        # Display area
                        area = cv2.contourArea(contour)
                        cv2.putText(frame, f"Area: {int(area)}", (10, 30), 
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
                    
                    # Control mouse
                    self.control_mouse(position)
                    
                    # Detect gestures
                    self.detect_gestures(frame, position, contour)
                
                cv2.putText(
                    frame,
                    f"Mouse: {'ON' if self.mouse_mode else 'OFF'}",
                    (10, h - 20),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2,
                )
                
                cv2.imshow("GestureWave (OpenCV) - Show BLUE object", frame)
                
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
        except Exception as e:
            print(f"\n[ERROR] {e}")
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
    demo = GestureMouseDemo()
    demo.run()