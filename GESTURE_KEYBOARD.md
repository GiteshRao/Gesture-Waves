# Gesture-Based Virtual Keyboard

This document explains how to use the gesture-based virtual keyboard feature in GestureWave.

## Overview

The Gesture-Based Virtual Keyboard allows users to type using hand gestures detected by a webcam. This feature is particularly useful for:
- Accessibility purposes
- Hygiene (touchless interaction)
- Presentations
- Creative work where a physical keyboard might be inconvenient

## How It Works

The system uses MediaPipe's hand tracking technology to:
1. Detect your hand in the webcam feed
2. Track your index finger position
3. Map finger position to keyboard keys
4. Recognize gestures for key presses

## Gesture Controls

- **Index Finger Tracking**: Move your index finger over the virtual keyboard to highlight keys
- **Pinch Gesture**: Pinch with your thumb and index finger to press the highlighted key
- **Two-Finger Tap**: Tap your index and middle fingers together to type a space
- **Toggle Control**: Press 'K' to enable/disable keyboard mode

## Setup Instructions

1. Ensure you have a working webcam connected to your computer
2. Make sure no other application is using the webcam
3. Run the gesture keyboard script using one of these methods:
   - Double-click `run_keyboard_gesture.bat`
   - Or run from command line: `py -3.10 keyboard_gesture.py`

## Usage Tips

1. Position your hand so that it's clearly visible to the webcam
2. Ensure good lighting conditions for better hand detection
3. Keep your hand at a comfortable distance from the camera
4. Make deliberate gestures for better recognition
5. The system has a cooldown period between key presses to prevent accidental multiple presses

## Technical Details

The implementation is based on:
- MediaPipe for hand tracking
- OpenCV for camera input
- PyAutoGUI for simulating keyboard input
- Custom gesture recognition algorithms

## Troubleshooting

- If the camera doesn't start, check that no other application is using it
- If hand tracking is inaccurate, try adjusting lighting conditions
- If gestures aren't being recognized, ensure you're making clear, deliberate movements
- If you get Python import errors, make sure all required packages are installed

## Required Python Packages

Make sure you have these packages installed:
```
pip install opencv-python mediapipe pyautogui
```

## Future Enhancements

Possible improvements include:
- Multi-hand support for more complex gestures
- Customizable keyboard layouts
- Adjustable sensitivity settings
- Integration with the web interface
- Support for additional gestures (e.g., swipe for navigation)