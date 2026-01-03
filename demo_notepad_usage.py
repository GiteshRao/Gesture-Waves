#!/usr/bin/env python3
"""
Demo: Using Gesture Keyboard with Notepad
This script provides instructions for using the gesture keyboard with Notepad
"""

import time
import subprocess
import os

def demo_notepad_usage():
    print("=== Gesture Keyboard Notepad Demo ===")
    print()
    print("This demo will show you how to use the gesture keyboard with Notepad.")
    print()
    
    # Instructions
    print("INSTRUCTIONS:")
    print("1. This script will open Notepad for you")
    print("2. Run the gesture keyboard in another terminal:")
    print("   py -3.10 enhanced_keyboard_gesture.py")
    print("3. Position your hand in front of the webcam")
    print("4. Switch to the Notepad window")
    print("5. Use these gestures to type:")
    print("   - Move index finger to control cursor")
    print("   - Pinch (thumb+index) to press keys")
    print("   - Two-finger tap (index+middle) for space")
    print("   - Three-finger tap (index+middle+ring) for enter")
    print("6. Try typing: 'Hello World'")
    print()
    
    # Open Notepad
    print("Opening Notepad...")
    try:
        subprocess.Popen(['notepad.exe'])
        print("Notepad opened successfully!")
        print()
    except Exception as e:
        print(f"Could not open Notepad automatically: {e}")
        print("Please manually open Notepad (Start -> type 'notepad' -> Enter)")
        print()
    
    print("NEXT STEPS:")
    print("1. Run the gesture keyboard script in another terminal")
    print("2. Position your hand in front of the webcam")
    print("3. Click on the Notepad window to focus it")
    print("4. Try typing 'Hello World' using hand gestures")
    print("5. Use three-finger tap to press Enter")
    print()
    print("TIPS:")
    print("- Make sure Notepad is the active window")
    print("- Keep your hand flat and facing the camera")
    print("- Move your hand slowly and deliberately")
    print("- Ensure good lighting on your hand")

if __name__ == "__main__":
    demo_notepad_usage()