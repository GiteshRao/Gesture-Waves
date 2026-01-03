import pyautogui
import time

print("Testing cursor movement...")
print("Moving cursor to (100, 100)")
pyautogui.moveTo(100, 100)
time.sleep(1)

print("Moving cursor to (200, 200)")
pyautogui.moveTo(200, 200)
time.sleep(1)

print("Moving cursor to (300, 300)")
pyautogui.moveTo(300, 300)
time.sleep(1)

print("Test completed")