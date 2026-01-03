#!/usr/bin/env python3
"""
Simple script to start the gesture mouse controller
"""

import subprocess
import sys
import os

def main():
    # Get the directory of this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Path to the gesture mouse script
    gesture_script = os.path.join(script_dir, "gesture_mouse.py")
    
    # Run the gesture mouse script
    try:
        subprocess.run([sys.executable, gesture_script], check=True)
    except subprocess.CalledProcessError as e:
        print(f"Error running gesture mouse script: {e}")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\nGesture mouse stopped by user")
        sys.exit(0)

if __name__ == "__main__":
    main()