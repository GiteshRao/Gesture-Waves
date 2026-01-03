# How to Use the Gesture-Based Virtual Keyboard

This guide explains how to use the gesture-based virtual keyboard feature in GestureWave.

## Prerequisites

1. A working webcam connected to your computer
2. Python 3.10 installed
3. Required Python packages:
   - opencv-python
   - mediapipe
   - pyautogui

## Installation

If you don't have the required packages installed, run:

```bash
py -3.10 -m pip install opencv-python mediapipe pyautogui
```

## Starting the Gesture Keyboard

You can start the gesture keyboard in two ways:

### Method 1: Using the Batch File (Windows)
1. Double-click on `run_keyboard_gesture.bat` in the project root directory

### Method 2: Using Command Line
1. Open a terminal/command prompt
2. Navigate to the project directory
3. Run:
   ```bash
   py -3.10 keyboard_gesture.py
   ```

## Using the Web Interface

1. Start the development server:
   ```bash
   npm run dev
   ```
2. Open your browser and navigate to the virtual keyboard page
3. Click "Enable Gesture Typing" to activate gesture control
4. A Python process will start in the background

## Gesture Controls

- **Index Finger Tracking**: Move your index finger over the virtual keyboard to highlight keys
- **Pinch Gesture**: Pinch with your thumb and index finger to press the highlighted key
- **Two-Finger Tap**: Tap your index and middle fingers together to type a space
- **Toggle Control**: Press 'K' to enable/disable keyboard mode

## Tips for Best Results

1. Ensure good lighting conditions for better hand detection
2. Position your hand so it's clearly visible to the webcam
3. Keep your hand at a comfortable distance from the camera
4. Make deliberate gestures for better recognition
5. The system has a cooldown period between key presses to prevent accidental multiple presses

## Troubleshooting

- If the camera doesn't start, check that no other application is using it
- If hand tracking is inaccurate, try adjusting lighting conditions
- If gestures aren't being recognized, ensure you're making clear, deliberate movements
- If you get Python import errors, make sure all required packages are installed

## Technical Details

The implementation uses:
- MediaPipe for hand tracking
- OpenCV for camera input
- PyAutoGUI for simulating keyboard input
- Custom gesture recognition algorithms

## Stopping the Gesture Keyboard

- Press 'Q' or 'Esc' in the OpenCV window
- Or close the window directly

When using the web interface, the Python process will automatically terminate when you close the virtual keyboard modal or disable gesture typing.