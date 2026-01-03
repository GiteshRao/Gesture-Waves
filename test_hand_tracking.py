#!/usr/bin/env python3
"""
Simple Hand Tracking Test
This script tests if MediaPipe can detect and track your hand
"""

import cv2
import mediapipe as mp

def test_hand_tracking():
    # Initialize MediaPipe Hands
    mp_hands = mp.solutions.hands
    hands = mp_hands.Hands(
        static_image_mode=False,
        max_num_hands=1,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5
    )
    mp_draw = mp.solutions.drawing_utils
    
    # Initialize camera
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("Error: Could not open camera")
        return
    
    print("Hand Tracking Test")
    print("Press 'q' to quit")
    print("Make sure your hand is visible to the camera")
    
    while True:
        success, image = cap.read()
        if not success:
            print("Error: Could not read frame")
            break
            
        # Flip the image horizontally for a later selfie-view display
        image = cv2.flip(image, 1)
        
        # Convert the BGR image to RGB
        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        
        # Process the image and find hands
        results = hands.process(image_rgb)
        
        # Draw hand annotations on the image
        if results.multi_hand_landmarks:
            for hand_landmarks in results.multi_hand_landmarks:
                # Draw landmarks and connections
                mp_draw.draw_landmarks(
                    image, 
                    hand_landmarks, 
                    mp_hands.HAND_CONNECTIONS
                )
                
                # Highlight the index finger tip (landmark 8)
                h, w, c = image.shape
                cx, cy = int(hand_landmarks.landmark[8].x * w), int(hand_landmarks.landmark[8].y * h)
                cv2.circle(image, (cx, cy), 15, (255, 0, 255), cv2.FILLED)
                print(f"Index finger position: ({cx}, {cy})")
        
        # Display instructions
        cv2.putText(image, "Show your hand to the camera", (10, 30), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        cv2.putText(image, "Press 'q' to quit", (10, 60), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        # Display the image
        cv2.imshow('Hand Tracking Test', image)
        
        # Break loop on 'q' key press
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break
    
    # Release resources
    cap.release()
    cv2.destroyAllWindows()
    print("Test completed")

if __name__ == "__main__":
    test_hand_tracking()