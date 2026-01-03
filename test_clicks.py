#!/usr/bin/env python3
"""
Test script for left and right click functionality
"""

import pyautogui
import time

def test_clicks():
    print("Testing left and right click functionality...")
    print("Make sure you have a text editor or notepad open and focused")
    print("The cursor will move to position (100, 100) and perform clicks")
    print()
    
    # Wait a few seconds to allow user to focus on a text editor
    print("Starting in 5 seconds... Please focus on a text editor window")
    time.sleep(5)
    
    # Move cursor to a known position
    print("Moving cursor to (100, 100)")
    pyautogui.moveTo(100, 100)
    time.sleep(1)
    
    # Test left click
    print("Performing left click")
    pyautogui.click(button="left")
    time.sleep(1)
    
    # Test right click
    print("Performing right click")
    pyautogui.click(button="right")
    time.sleep(1)
    
    print("Click test completed!")

if __name__ == "__main__":
    test_clicks()