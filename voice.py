#!/usr/bin/env python3
"""
Enhanced Jarvis Voice Assistant - Alexa-like functionality for Wavy
"""

import speech_recognition as sr
import pyttsx3
import webbrowser
import subprocess
import os
import time
import threading
import ast
import operator
import re
import json
from urllib.parse import quote_plus
import pyautogui
import psutil
from datetime import datetime
import random
import sys
# Use relative import for settings - MOCKED in main() for standalone running
# from server.config.settings import Settings

# Force unbuffered output
sys.stdout.flush()

WAKE = re.compile(r"^(?:(?:hey|hi|hello|ok|okay)[, ]+)?jarvis\b[,.!?: ]*", re.I)


def notify(status, **fields):
    print("@voice " + json.dumps(dict(status=status, **fields)), flush=True)


def calculate(expression):
    for word, symbol in (("multiplied by", "*"), ("divided by", "/"), ("times", "*"),
                         ("plus", "+"), ("minus", "-"), ("x", "*")):
        expression = re.sub(r"\b" + word + r"\b", symbol, expression)
    if len(expression) > 100:
        raise ValueError()
    ops = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
           ast.Div: operator.truediv, ast.Mod: operator.mod}

    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            result = node.value
        elif isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            result = -value(node.operand)
        elif isinstance(node, ast.BinOp) and type(node.op) in ops:
            result = ops[type(node.op)](value(node.left), value(node.right))
        else:
            raise ValueError()
        if not abs(result) <= 1e15:
            raise ValueError()
        return result
    return value(ast.parse(expression.strip(), mode="eval").body)


class JarvisVoiceAssistant:
    def __init__(self):
        print("[ROBOT] Initializing Jarvis Voice Assistant...")
        sys.stdout.flush()
        
        # Initialize speech recognition
        self.recognizer = sr.Recognizer()
        self.microphone = sr.Microphone()
        print("[SUCCESS] Microphone initialized")
        sys.stdout.flush()
        
        self.recognizer.pause_threshold = .55
        self.recognizer.non_speaking_duration = .35
        self.recognizer.operation_timeout = 8
        self.follow_until = 0
        self.listening = False

        # Jarvis greetings and acknowledgments
        self.greetings = [
            "Yes sir?",
            "At your service.", 
            "How may I help?",
            "Hello! Ready to assist."
        ]
        
        self.search_ack = [
            "Right away, sir. Searching for {query}.",
            "Here are the results for {query}, sir.",
            "I've opened a Google search for {query}, sir."
        ]
        
        self.open_ack = [
            "Opening {app}, sir.",
            "Launching {app} now.",
            "As you wish. Opening {app}."
        ]
        
        self.unknown_ack = [
            "I'm sorry sir, I didn't understand that command. You can say 'help' to see what I can do.",
            "My apologies, sir. I'm not familiar with that command.",
            "I'm afraid I'm not programmed for that, sir."
        ]
        
        # Enhanced responses for more interactivity
        self.acknowledgments = [
            "Understood, sir.",
            "Certainly, sir.",
            "Right away, sir.",
            "Of course, sir.",
            "Affirmative, sir."
        ]
        
        self.confirmations = [
            "Task completed, sir.",
            "Done, sir.",
            "Operation successful, sir.",
            "Mission accomplished, sir."
        ]
        
        # Scan for applications
        self.installed_apps = self._scan_applications()
        
        print(f"[ROBOT] Jarvis Voice Assistant initialized!")
        print(f"[PHONE] Found {len(self.installed_apps)} applications")
        sys.stdout.flush()
    
    def _scan_applications(self):
        """Scan for installed applications"""
        apps = {
            # Common Windows apps
            'notepad': 'notepad.exe',
            'calculator': 'calc.exe',
            'paint': 'mspaint.exe',
            'explorer': 'explorer.exe',
            'file manager': 'explorer.exe',
            'folder': 'explorer.exe',
            'files': 'explorer.exe',
            'task manager': 'taskmgr.exe',
            'control panel': 'control.exe',
            'command prompt': 'cmd.exe',
            'powershell': 'powershell.exe',
            'snipping tool': 'SnippingTool.exe',
            'magnifier': 'magnify.exe',
            'character map': 'charmap.exe',
            'device manager': 'devmgmt.msc',
            'disk management': 'diskmgmt.msc',
            'event viewer': 'eventvwr.msc',
            'services': 'services.msc',
            'system configuration': 'msconfig.exe',
            'resource monitor': 'resmon.exe',
            'performance monitor': 'perfmon.exe',
            'disk cleanup': 'cleanmgr.exe',
            'defragment': 'dfrgui.exe',
            'settings': 'ms-settings:',
            'photos': 'ms-photos:',
            'gallery': 'ms-photos:',
            'images': 'ms-photos:',
            'calendar': 'outlookcal:',
            'mail': 'outlookmail:',
            'maps': 'bingmaps:',
            'weather': 'bingweather:',
            'news': 'bingnews:',
            'store': 'ms-windows-store:',
            'xbox': 'xbox:',
            'groove music': 'mswindowsmusic:',
            'music': 'mswindowsmusic:',
            'movies tv': 'mswindowsvideo:',
            'videos': 'mswindowsvideo:'
        }
        
        # Add browsers if found
        browser_paths = {
            'chrome': r'C:\Program Files\Google\Chrome\Application\chrome.exe',
            'firefox': r'C:\Program Files\Mozilla Firefox\firefox.exe',
            'edge': r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
        }
        
        for name, path in browser_paths.items():
            if os.path.exists(path):
                apps[name] = path
                apps[f'{name} browser'] = path
                apps['browser'] = path  # Generic browser command
        
        return apps
    
    def speak(self, text, force=False):
        notify("Speaking", reply=text)
        try:
            print(f"[ROBOT] Jarvis: {text}")
            sys.stdout.flush()
            
            # Create a fresh TTS engine each time to avoid issues
            tts_engine = pyttsx3.init()
            
            # Configure the TTS engine
            try:
                voices = tts_engine.getProperty('voices')
                voice_list = []
                
                if isinstance(voices, (list, tuple)):
                    voice_list = list(voices)
                else:
                    pass
                
                if voice_list:
                    # Prefer male voice for Jarvis (e.g., David, Mark, or 'male')
                    found_voice = False
                    for voice in voice_list:
                        if hasattr(voice, 'name') and ('david' in voice.name.lower() or 'male' in voice.name.lower()) and 'female' not in voice.name.lower():
                            tts_engine.setProperty('voice', voice.id)
                            print(f"Selected voice: {voice.name}")
                            found_voice = True
                            break
                    if not found_voice:
                        tts_engine.setProperty('voice', voice_list[0].id)
                        if hasattr(voice_list[0], 'name'):
                            print(f"Using default voice: {voice_list[0].name}")
                
                tts_engine.setProperty('rate', 160)  # Slightly faster for Jarvis
                tts_engine.setProperty('volume', 0.9)  # Clear and loud
            except Exception as e:
                print(f"[WARNING] TTS configuration error: {e}")
                print("[INFO] Using default TTS settings")
            
            tts_engine.say(text)
            tts_engine.runAndWait()
            print("[SUCCESS] Speech completed")
            sys.stdout.flush()
            return True
        except Exception as e:
            print(f"[ERROR] TTS Error: {e}")
            sys.stdout.flush()
            print(f"[ROBOT] Jarvis (text only): {text}")
            sys.stdout.flush()
            
            # Try alternative method
            try:
                import winsound
                # Beep to indicate speech attempt
                winsound.Beep(1000, 500)
                print("[BEEP] TTS failed, beeped instead")
            except:
                pass
            return False
    
    def listen_for_command(self, source):
        follow = time.monotonic() < self.follow_until
        notify("Listening for a follow-up" if follow else "Listening for Hey Jarvis")
        try:
            audio = self.recognizer.listen(source, timeout=3, phrase_time_limit=8)
            notify("Recognizing speech")
            return self.recognizer.recognize_google(audio, language="en-US")
        except sr.WaitTimeoutError:
            return None
        except sr.UnknownValueError:
            if follow:
                notify("Could not understand that. Please repeat.")
                time.sleep(.8)
        except sr.RequestError:
            notify("Speech service unavailable. Check your connection.")
            time.sleep(3)

    def open_application(self, app_name):
        """Open an application with detailed feedback"""
        app_name = app_name.lower().strip()
        print(f"[SEARCH] Looking for application: '{app_name}'")
        
        aliases = {"google chrome": "chrome", "microsoft edge": "edge",
                   "note pad": "notepad", "file explorer": "explorer"}
        app_name = aliases.get(app_name, app_name)
        if app_name in ("youtube", "google"):
            return self.open_site(app_name)
        path = self.installed_apps.get(app_name)
        if path:
            try:
                if path.endswith((".msc", ":")):
                    os.startfile(path)
                else:
                    subprocess.Popen([path])
                self.speak(f"Opening {app_name}.")
                return True
            except OSError:
                pass
        self.speak(f"I couldn't open {app_name}. Try Calculator or Notepad.")
        return False

    def open_site(self, name):
        webbrowser.open("https://www." + name + ".com/")
        self.speak(f"Opening {name}.")

    def google_search(self, query):
        """Perform Google search"""
        try:
            print(f"[SEARCH] Searching Google for: {query}")
            search_url = f"https://www.google.com/search?q={quote_plus(query)}"
            webbrowser.open(search_url)
            # --- IMPROVEMENT ---
            self.speak(random.choice(self.search_ack).format(query=query))
            return True
        except Exception as e:
            print(f"[ERROR] Search error: {e}")
            self.speak(f"Sorry sir, I couldn't search for {query}")
            return False
    
    def process_command(self, command):
        """Process voice command with detailed logging"""
        if not command:
            print("[WARNING] Empty command received")
            return True
        
        print(f"[TARGET] Processing command: '{command}'")
        
        command = WAKE.sub("", command.lower()).strip(" .?!")
        command = re.sub(r"^(?:please |can you |could you )+", "", command)
        command = re.sub(r"[, ]+please$", "", command)
        if not command or command in ("hello", "hi", "hey"):
            print("[WAVE] Greeting detected")
            self.speak(random.choice(self.greetings))
        
        elif 'how are you' in command:
            print("[QUESTION] Status question detected")
            responses = [
                "All systems operational, sir. Ready to assist you.",
                "I'm functioning at optimal capacity, sir.",
                "Systems running smoothly, sir. How can I help?",
                "Operating at peak efficiency, sir. What can I do for you?"
            ]
            self.speak(random.choice(responses))
        
        elif 'your name' in command or 'who are you' in command:
            print("[ROBOT] Identity question detected") 
            self.speak("I am Jarvis, your personal AI assistant, sir.")
        
        elif any(word in command for word in ['thank', 'thanks']):
            print("[THANKS] Thank you detected")
            responses = [
                "You're welcome, sir. Always happy to help!",
                "My pleasure, sir.",
                "Happy to assist, sir.",
                "Anytime, sir."
            ]
            self.speak(random.choice(responses))
        
        # Application control
        elif command.startswith(('open ', 'launch ', 'start ')):
            print("[PHONE] Application command detected")
            app_name = command.replace('open ', '').replace('launch ', '').replace('start ', '').strip()
            print(f"[TARGET] App to open: '{app_name}'")
            self.open_application(app_name)
        elif command.startswith(('search ', 'google ', 'look up ')):
            query = re.sub(r"^(?:search(?: google)?(?: for)?|google|look up) ", "", command)
            self.google_search(query)
        elif command.startswith(('what is ', "what's ", 'who is ', 'when is ', 'where is ', 'how to ')) and not re.fullmatch(
                r"(?:what is|what's) (?:the |my |today's |current )*(?:time|date|battery(?: level| status)?)", command):
            self.google_search(command)

        # System information
        elif 'time' in command:
            print("[TIME] Time request detected")
            current_time = datetime.now().strftime("%I:%M %p")
            response = f"It's {current_time}, sir."
            self.speak(response)
        
        elif 'date' in command:
            print("[DATE] Date request detected")
            current_date = datetime.now().strftime("%A, %B %d, %Y")
            response = f"Today is {current_date}, sir."
            self.speak(response)
        
        elif 'battery' in command:
            print("[BATTERY] Battery status requested")
            self.get_battery_status()
        
        elif 'system status' in command:
            print("[COMPUTER] System status requested")
            self.get_system_status()
        
        # Media control
        elif 'play music' in command:
            print("[MUSIC] Play music command")
            pyautogui.press('playpause')
            self.speak("Playing music, sir.")
        
        elif 'pause music' in command or 'stop music' in command:
            print("[PAUSE] Pause music command")
            pyautogui.press('playpause')
            self.speak("Music paused, sir.")
        
        elif 'next song' in command:
            print("[NEXT] Next song command")
            pyautogui.press('nexttrack')
            self.speak("Next song, sir.")
        
        elif 'previous song' in command:
            print("[PREV] Previous song command")
            pyautogui.press('prevtrack')
            self.speak("Previous song, sir.")
        
        # Volume control
        elif 'volume up' in command:
            print("[VOLUME] Volume up command")
            pyautogui.press('volumeup')
            self.speak("Volume increased, sir.")
        
        elif 'volume down' in command:
            print("[VOLUME] Volume down command")
            pyautogui.press('volumedown')
            self.speak("Volume decreased, sir.")
        
        elif 'volume mute' in command or 'mute' in command:
            print("[MUTE] Mute command")
            pyautogui.press('volumemute')
            self.speak("Volume muted, sir.")
        
        # Computer control
        elif 'screenshot' in command:
            print("[CAMERA] Screenshot command")
            filename = f"screenshot_{int(time.time())}.png"
            pyautogui.screenshot().save(filename)
            self.speak(f"Screenshot saved as {filename}, sir.")
        
        elif command in ("lock computer", "lock screen", "lock my computer", "lock my screen"):
            print("[LOCK] Lock computer command")
            pyautogui.hotkey('win', 'l')
            self.speak("Locking computer, sir.")
        
        # Enhanced commands for more interactivity
        elif 'tell me a joke' in command:
            print("[FUN] Joke requested")
            jokes = [
                "Why don't scientists trust atoms? Because they make up everything!",
                "What did one wall say to the other wall? I'll meet you at the corner!",
                "Why did the scarecrow win an award? Because he was outstanding in his field!",
                "What do you call a fake noodle? An impasta!",
                "How does a penguin build its house? Igloos it together!"
            ]
            joke = random.choice(jokes)
            self.speak(joke)
        
        elif 'flip a coin' in command:
            print("[GAME] Coin flip requested")
            result = random.choice(['heads', 'tails'])
            self.speak(f"It's {result}, sir.")
        
        elif 'roll a dice' in command or 'roll dice' in command:
            print("[GAME] Dice roll requested")
            result = random.randint(1, 6)
            self.speak(f"You rolled a {result}, sir.")
        
        elif 'calculate' in command:
            print("[MATH] Calculation requested")
            try:
                # Extract numbers and operation
                expression = command.replace('calculate', '').strip()
                result = calculate(expression)
                self.speak(f"The result is {result}, sir.")
            except:
                self.speak("Sorry sir, I couldn't calculate that.")
        
        # Help
        elif 'help' in command or 'what can you do' in command:
            print("[QUESTION] Help requested")
            self.show_help()
        
        # Exit commands
        elif any(word in command for word in ['goodbye', 'exit', 'stop listening', 'bye', 'shut down', 'offline']):
            print("[WAVE] Exit command detected")
            self.speak("Goodbye sir. Jarvis going offline.")
            return False
        
        else:
            print(f"[QUESTION] Unknown command: '{command}'")
            # --- IMPROVEMENT ---
            self.speak(random.choice(self.unknown_ack))
        
        return True
    
    def get_battery_status(self):
        """Get battery status"""
        try:
            battery = psutil.sensors_battery()
            if battery:
                percent = battery.percent
                plugged = "charging" if battery.power_plugged else "on battery power"
                response = f"Battery level is {percent}% and {plugged}, sir."
                self.speak(response)
            else:
                self.speak("Battery information is not available on this system, sir.")
        except Exception as e:
            print(f"[ERROR] Battery status error: {e}")
            self.speak("Sorry sir, I couldn't get battery information.")
    
    def get_system_status(self):
        """Get system status"""
        try:
            cpu = psutil.cpu_percent(interval=1)
            memory = psutil.virtual_memory().percent
            response = f"System status: CPU usage is {cpu}%, Memory usage is {memory}%, sir."
            self.speak(response)
        except Exception as e:
            print(f"[ERROR] System status error: {e}")
            self.speak("Sorry sir, I couldn't get system information.")
    
    def show_help(self):
        """Show help information"""
        help_text = (
            "I am Jarvis, your personal AI assistant. I can open applications, "
            "search Google, control your computer, tell you the time and date, "
            "check system status, and control music. Just say 'Hey Jarvis' followed by your request, sir!"
        )
        self.speak(help_text)
    
    def handle_phrase(self, phrase):
        phrase = phrase.strip()
        wake = WAKE.match(phrase)
        if not wake and time.monotonic() >= self.follow_until:
            return True
        command = phrase[wake.end():] if wake else phrase
        notify("Processing command", heard=phrase, reply="")
        if not command:
            self.speak("Yes?")
        elif not self.process_command(command):
            return False
        self.follow_until = time.monotonic() + 30
        return True

    def start_assistant(self):
        notify("Calibrating microphone")
        with self.microphone as source:
            self.recognizer.adjust_for_ambient_noise(source, duration=.6)
        while True:
            # Close the microphone during speech playback to avoid hearing Jarvis.
            with self.microphone as source:
                phrase = self.listen_for_command(source)
            if phrase and not self.handle_phrase(phrase):
                return


# This wrapper class is for integrating with a larger application.
# It is not used by the main() function below but is kept for compatibility.
class VoiceAssistant:
    """Wrapper class for JarvisVoiceAssistant to match expected interface"""
    
    def __init__(self, settings): # Settings class is defined in main()
        self.settings = settings
        self.jarvis = None
        self.listening = False
        
    def start_listening(self):
        """Start the voice assistant"""
        try:
            self.jarvis = JarvisVoiceAssistant()
            self.listening = True
            print("[SUCCESS] Voice assistant started")
        except Exception as e:
            print(f"[ERROR] Failed to start voice assistant: {e}")
    
    def stop_listening(self):
        """Stop the voice assistant"""
        self.listening = False
        print("[STOP] Voice assistant stopped")
    
    def get_status(self):
        """Get voice assistant status"""
        return {
            'active': self.listening,
            'jarvis_available': self.jarvis is not None
        }

def main():
    notify("Starting microphone")
    try:
        JarvisVoiceAssistant().start_assistant()
    except (OSError, AttributeError):
        notify("Microphone unavailable. Check Windows permissions and the input device.")
        return 1
    except Exception:
        notify("Voice assistant stopped unexpectedly. Restart to try again.")
        return 1
    notify("Voice assistant stopped")
    return 0


if __name__ == "__main__":
    sys.exit(main())
