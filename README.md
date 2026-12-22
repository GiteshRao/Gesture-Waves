# GestureWave

**[Launch the browser edition](https://gesture-waves-preview.onrender.com/) · [Browser controls](#browser-edition-on-render)**

Control a Windows PC with a webcam and microphone. GestureWave turns hand movements into mouse clicks, keystrokes, slide changes, and game controls. Its voice assistant, Jarvis, can launch apps and respond to spoken commands.

[Install and run](#install-and-run) · [Controls](#controls) · [Troubleshooting](#troubleshooting) · [Development](#development)

| Mode | What you can do | Input |
| --- | --- | --- |
| [Virtual Mouse](#virtual-mouse) | Point, select items, and open context menus | Index finger and pinch gestures |
| [Virtual Keyboard](#virtual-keyboard) | Type into Notepad using the on-screen keyboard | Point and pinch |
| [Presentation Mode](#presentation-mode) | Navigate slides and exit a slideshow | Sideways swipes and an open palm |
| [Gaming Mode](#gaming-mode) | Control keyboard games with custom bindings | Directional flicks and a pinch |
| [Voice Assistant](#voice-assistant) | Open apps, search the web, and control media | Spoken English commands |

## Install and run

### Requirements

- Windows 10 or 11, 64-bit, with a webcam for hand tracking and a microphone for voice commands.
- [Git](https://git-scm.com/download/win), [Node.js](https://nodejs.org/) 22.12 or newer with npm, and [Python 3.10](https://www.python.org/downloads/release/python-31011/) 64-bit with the Windows launcher and Tcl/Tk.
- Internet access for installing dependencies, online games, and Google speech recognition. PowerPoint is useful for the presentation launcher.

### 1. Clone the repository

Run these commands in PowerShell.

```powershell
git clone https://github.com/GiteshRao/Gesture-Waves.git
Set-Location Gesture-Waves
npm.cmd ci
```

### 2. Set up the Python controllers

```powershell
py -3.10 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Keep the MediaPipe, OpenCV, and NumPy versions in [requirements.txt](requirements.txt) together. The controllers use the MediaPipe Hands API provided by those versions.

### 3. Start GestureWave

Run these two lines from the repository root each time you open a new PowerShell session.

```powershell
$env:PYTHON_BIN = (Resolve-Path .\.venv\Scripts\python.exe).Path
npm.cmd run dev -- --host 127.0.0.1
```

Open [http://127.0.0.1:8081](http://127.0.0.1:8081). If Vite selects another port, use the **Local** address printed in the terminal. The same command starts the React dashboard and Express API. Leave PowerShell running.

**First run:** Open Gaming Mode and select **Practice**. Hold one open hand in view and move it left or right. You should see a mirrored preview, hand landmarks, and a gesture label. Practice sends no keystrokes.

> [!IMPORTANT]
> Run GestureWave locally on the PC you want to control. The Python processes can move the real pointer, type, and open apps. Keep the server on loopback. Stop one camera mode before starting another. Stop active controllers in the dashboard before closing the app, then press **Ctrl+C** in PowerShell.

## Controls

### Virtual Mouse

Choose **Try Virtual Mouse**. Spread your fingers to start, then aim with your index finger. The floating preview shows the tracking area and current speed.

| Action | Gesture or shortcut |
| --- | --- |
| Move the pointer | Move your index fingertip inside the guide box |
| Left-click | Keep your index finger steady and touch your thumb to its tip |
| Right-click | Bring your middle fingertip to your index fingertip with the thumb apart |
| Pause or resume | **F8**. While paused, drag the preview to reposition it |
| Stop | **F9** or **Stop Virtual Mouse** |

The pointer briefly locks as you pinch. Separate your fingers after each click to prepare for the next one. Start with **50% sensitivity**. Lower it for precise selection or raise it to cover the screen with less hand travel.

### Virtual Keyboard

1. Select **Try Virtual Keyboard** to display the keyboard and open Notepad.
2. Choose **Enable Gesture Typing** and keep the browser keyboard visible.
3. Move the pointer over a key with your index finger. Pinch your thumb and index finger to click the key, then release. Check Notepad for the result.

The highlight in the camera view helps you aim. Hovering alone does not type. Allow about one second between gesture clicks. You can also click the on-screen keys directly.

Choose **Disable Gesture Typing** to finish. With the camera window focused, **K** toggles tracking and **Q** or **Esc** closes the controller.

### Presentation Mode

Choose **Start Presentation Control**, open your deck, and focus the slideshow window. The controller sends standard keyboard shortcuts to the active window.

| Gesture | Key | Action |
| --- | --- | --- |
| Swipe your index fingertip right | Right arrow | Next slide |
| Swipe your index fingertip left | Left arrow | Previous slide |
| Hold an open palm for about one second | Esc | Exit the slideshow |

Allow about one second between slide changes. Exiting the slideshow leaves hand tracking running. Select **Stop Presentation Control** to release the camera.

### Gaming Mode

Use **Practice** to tune the controls. **Start Subway Surfers · Poki** and **Start Temple Run 2 · Poki** open the selected game in your default browser and start the Runner preset. Click inside the game to give it focus. Keep the dashboard open.

| Gesture | Runner | WASD |
| --- | --- | --- |
| Swipe left | Left arrow | A |
| Swipe right | Right arrow | D |
| Flick up | Up arrow | W |
| Flick down | Down arrow | S |
| Pinch thumb and index finger | Space | Space |

- **Fast mode:** Swipe anywhere in view. Use a short flick to jump or roll. Return gently to reset, or snap back for an intentional opposite move. With Fast mode off, begin near the center and return there to repeat a move.
- **Sensitivity:** Adjust horizontal and vertical sliders independently. Raise the relevant slider for missed flicks and lower it if ordinary returns trigger actions.
- **Other games:** Choose a preset or remap each gesture, enter the beginning of the game window title, and select **Start live**. Each gesture taps one key. Games that require held keys or touch input may need different controls.
- **Focus and stop:** Controls pause when the selected game loses focus. Hold **F9** or click **Stop controller** to end the session.

### Voice Assistant

Select **Try Voice Assistant**. Let the microphone calibrate, then say **“Hey Jarvis, open Calculator.”** The dashboard shows the listening state, last accepted phrase, and reply. Follow-up commands work without the wake phrase for 30 seconds after each response.

| Try saying | Expected action |
| --- | --- |
| “Hey Jarvis, open Notepad” | Launch Notepad |
| “Search for Python tutorials” | Open a Google search |
| “What time is it?” | Read the local time |
| “Calculate 12 plus 4 times 3” | Speak the result |
| “Pause music” or “Volume up” | Send a media control |
| “Stop listening” | End the assistant during a conversation |

Outside the follow-up window, say **“Jarvis, stop listening”** or click **Stop Voice Assistant**. The optional browser wake-word test only checks recognition in supported browsers.

> [!NOTE]
> Webcam tracking runs locally. While the desktop voice assistant is active, captured speech is sent to Google for recognition **before** the wake phrase is checked. Text-to-speech uses the local Windows voice engine.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Python modules are missing | Open `/api/python/info` on the local dashboard server. Confirm the command points to `.venv\Scripts\python.exe`. Set `PYTHON_BIN` before restarting Vite. |
| Camera or microphone will not open | Close other camera modes and check Windows privacy settings for desktop app access to the camera and microphone. |
| The preview loses your hand | Use even lighting, keep your palm in frame, and try shorter movements. |
| Gestures appear but the game does nothing | Leave Practice, focus the game, and check that the window title and key bindings match. |
| Voice recognition fails | Check the default input device, internet connection, and dashboard status. Speak after calibration. |

## Browser edition on Render

[Open GestureWave online](https://gesture-waves-preview.onrender.com/) without installing Python. Use a current desktop browser, allow camera access when prompted, and show one open hand. F9 stops the camera. Video processing runs on the device using [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) and the [float16 model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

| Browser tool | How to use it |
| --- | --- |
| Virtual Mouse | Move the in-page cursor with the index finger. Pinch to select a tool and draw in the canvas. |
| Virtual Keyboard | Pinch to enter the highlighted key. Touch index and middle fingers to delete. Copy notes before navigating away. |
| Presentation | Load a local PDF. Swipe left or right through the slides. |
| Gaming | Play Orbit Dash. Pinch to play or pause and swipe to move, jump or duck. |
| Voice | Ask Jarvis to tell the time, open a tool or search. Speech support varies by browser and audio may be sent to its recognition service. Typed commands also work. |

### Poki controls in Chrome

1. Open [Gaming Mode](https://gesture-waves-preview.onrender.com/gaming-mode) in desktop Chrome. Download the [extension ZIP](https://gesture-waves-preview.onrender.com/gesturewave-chrome.zip) and extract it to a permanent folder.
2. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select the folder containing `manifest.json`. Refresh Gaming Mode.
3. Choose **Start Subway Surfers** or **Start Temple Run 2**. Allow the camera on GestureWave. Keep the floating preview and the GestureWave tab open. Click Play inside the game to focus it.
4. Swipe left, right, up or down for the corresponding arrow. Adjust sensitivity in the preview. Close the preview to stop.

The extension relays directions to the selected game frame. Camera frames stay on your device. The connection indicator confirms a focused game canvas, not whether the game accepted the key. If synthetic keys are ignored, use the Windows edition. Native apps and other external games still require the Windows edition. No local server is needed for these two launchers.

For maintainers, the extension source is in [extension](extension). Rebuild the archive with `tar.exe -a -cf public/gesturewave-chrome.zip -C extension manifest.json bridge.js worker.js player.js` on Windows after editing it.

Render uses [render.yaml](render.yaml) with SKIP_INSTALL_DEPS=true, an npm-only build and a rewrite to index.html. To test the hosted build, run `npm run build:preview` followed by `npx vite preview --outDir dist/spa`.

## Development

The [React client](client/) uses TypeScript, Vite, and Tailwind CSS. [Express routes](server/routes/) launch local Python processes through the [runtime resolver](server/pythonRuntime.ts). The controllers use OpenCV and MediaPipe for hand tracking, and PyAutoGUI or Windows input events for desktop control.

Run these checks from the repository root after installing dependencies.

```powershell
npm.cmd run typecheck
.\.venv\Scripts\python.exe -m unittest test_gaming_controller test_cursor_filter test_mouse_guard test_voice_commands
```

These checks cover TypeScript, gesture sequences, pointer smoothing, click handling, and command parsing. Test physical camera tracking, microphone recognition, and game compatibility separately on the target PC.
