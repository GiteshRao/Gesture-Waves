# Troubleshooting Cursor Movement Issues

If you're experiencing issues with the cursor not moving along with your hand in the gesture-based virtual keyboard, here are some common causes and solutions:

## 1. Camera Issues

### Problem: Camera not accessible
- **Symptoms**: No video feed, "Could not open camera" error
- **Solution**: 
  - Ensure no other application is using the camera
  - Check camera permissions in Windows settings
  - Try running the script as administrator

### Problem: Poor lighting conditions
- **Symptoms**: Hand not detected consistently, jittery movement
- **Solution**:
  - Ensure adequate lighting on your hand
  - Avoid backlighting (light source behind your hand)
  - Position yourself facing a light source

## 2. Hand Detection Issues

### Problem: Hand not detected
- **Symptoms**: No landmarks visible, cursor not moving
- **Solution**:
  - Make sure your entire hand is visible to the camera
  - Keep your hand flat and facing the camera
  - Try different hand positions

### Problem: Inconsistent detection
- **Symptoms**: Cursor jumps around, intermittent movement
- **Solution**:
  - Move your hand more slowly and deliberately
  - Ensure consistent lighting
  - Clean your camera lens

## 3. Coordinate Mapping Issues

### Problem: Cursor moves in wrong direction
- **Symptoms**: Moving hand left moves cursor right, or vice versa
- **Solution**:
  - The script uses `cv2.flip(frame, 1)` to mirror the image
  - If this causes confusion, you can modify the script to remove the flip

### Problem: Cursor movement is too slow or too fast
- **Symptoms**: Cursor lags behind hand movement or moves too quickly
- **Solution**:
  - Adjust the `sensitivity` parameter in the script
  - Modify the `smoothing_factor` (higher = smoother but slower, lower = more responsive but jittery)

## 4. Performance Issues

### Problem: Laggy cursor movement
- **Symptoms**: Delay between hand movement and cursor response
- **Solution**:
  - Close other CPU-intensive applications
  - Reduce camera resolution in the script
  - Adjust the `update_interval` parameter (lower values = more frequent updates)

## 5. Testing Your Setup

### Run the Debug Script
Use the debug version to see if coordinates are being detected:
```
py -3.10 debug_keyboard_gesture.py
```

Look for output like:
```
[DEBUG] Camera: (300, 154) -> Screen: (861, 414)
```

If you see this output, the hand tracking is working correctly.

### Test PyAutoGUI Directly
Run a simple cursor movement test:
```python
import pyautogui
import time

pyautogui.moveTo(100, 100)
time.sleep(1)
pyautogui.moveTo(500, 500)
```

If the cursor doesn't move, there may be an issue with PyAutoGUI or system permissions.

## 6. Enhanced Version Features

The enhanced version includes several improvements:
- Higher sensitivity for more responsive movement
- Visual crosshair in the center of the camera view
- Better coordinate mapping
- More frequent cursor updates

To use the enhanced version:
```
py -3.10 enhanced_keyboard_gesture.py
```

## 7. Common Solutions

1. **Restart the script** - Sometimes a simple restart resolves detection issues
2. **Check camera placement** - Ensure the camera has a clear view of your hand
3. **Adjust lighting** - Good lighting is crucial for hand detection
4. **Update drivers** - Ensure your camera drivers are up to date
5. **Run as administrator** - Some systems require elevated permissions for camera access

## 8. System Requirements

- Python 3.10
- OpenCV (`cv2`)
- MediaPipe
- PyAutoGUI
- Webcam with at least 640x480 resolution

Install required packages:
```
py -3.10 -m pip install opencv-python mediapipe pyautogui
```

## 9. Still Having Issues?

If you're still experiencing problems:

1. Run the hand tracking test script:
   ```
   run_hand_tracking_test.bat
   ```
   
2. Check that you can see your hand landmarks in the OpenCV window

3. Verify that the camera feed is clear and well-lit

4. Try moving your hand more slowly and deliberately

5. If the hand tracking test works but the keyboard script doesn't, the issue is likely in the coordinate mapping or cursor control code

If none of these solutions work, please provide:
- The exact error messages you're seeing
- Your system specifications (Windows version, Python version)
- Camera model
- Any modifications you've made to the scripts