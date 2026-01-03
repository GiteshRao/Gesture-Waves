@echo off
echo Starting Hand Tracking Test...
echo Make sure your webcam is connected and not in use by another application.
echo.

py -3.10 test_hand_tracking.py

echo.
echo Hand Tracking Test finished.
pause