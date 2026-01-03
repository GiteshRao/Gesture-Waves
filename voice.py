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
import pyautogui
import psutil
from datetime import datetime
import random
import sys
# Use relative import for settings - MOCKED in main() for standalone running
# from server.config.settings import Settings

# Force unbuffered output
sys.stdout.flush()

class JarvisVoiceAssistant:
    """Enhanced Alexa-like voice assistant named Jarvis"""
    
    def __init__(self):
        print("[ROBOT] Initializing Jarvis Voice Assistant...")
        sys.stdout.flush()
        
        # Initialize speech recognition
        self.recognizer = sr.Recognizer()
        self.microphone = sr.Microphone()
        print("[SUCCESS] Microphone initialized")
        sys.stdout.flush()
        
        # Test TTS immediately
        print("[SPEAKER] Testing text-to-speech...")
        self.speak("Jarvis online and ready for commands, sir.", force=True)
        
        # Wake words - now for Jarvis!
        self.wake_words = ['jarvis', 'hey jarvis', 'ok jarvis', 'hello jarvis']
        self.listening = False
        self.conversation_mode = False
        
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
        """Convert text to speech with error handling - creates fresh engine each time"""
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
    
    def listen_for_command(self):
        """Listen for a single command with better error handling"""
        try:
            print("[MIC] Listening...")
            with self.microphone as source:
                # Adjust for ambient noise
                self.recognizer.adjust_for_ambient_noise(source, duration=1)
                # Listen with longer timeout
                audio = self.recognizer.listen(source, timeout=10, phrase_time_limit=8)
            
            print("[TARGET] Processing speech...")
            # Use the recognize_google method from speech_recognition
            command = self.recognizer.recognize_google(audio, language='en-US')  # type: ignore
            print(f"[EAR] Heard: '{command}'")
            return command.lower()
            
        except sr.UnknownValueError:
            print("[QUESTION] Could not understand audio - please speak clearly")
            # --- IMPROVEMENT ---
            self.speak("I'm sorry, I didn't quite catch that. Please speak clearly.")
            return None
        except sr.RequestError as e:
            print(f"[ERROR] Speech recognition service error: {e}")
            # --- IMPROVEMENT ---
            self.speak("I'm having trouble connecting to the speech service, sir. Please check the internet connection.")
            return None
        except sr.WaitTimeoutError:
            print("[TIMER] No speech detected - continuing to listen...")
            return None
        except Exception as e:
            print(f"[ERROR] Unexpected error in listen_for_command: {e}")
            return None
    
    def open_application(self, app_name):
        """Open an application with detailed feedback"""
        app_name = app_name.lower().strip()
        print(f"[SEARCH] Looking for application: '{app_name}'")
        
        # Find matching app
        for app_key, app_path in self.installed_apps.items():
            if app_name in app_key or app_key in app_name:
                try:
                    print(f"[SUCCESS] Found match: {app_key} -> {app_path}")
                    if app_path.startswith('ms-'):
                        os.system(f'start {app_path}')
                    else:
                        subprocess.Popen([app_path])
                    
                    # --- IMPROVEMENT ---
                    self.speak(random.choice(self.open_ack).format(app=app_key))
                    return True
                except Exception as e:
                    print(f"[ERROR] Error opening {app_key}: {e}")
        
        # Fallback - try direct execution
        try:
            print(f"[RETRY] Trying direct execution: {app_name}.exe")
            subprocess.Popen([f"{app_name}.exe"])
            # --- IMPROVEMENT ---
            self.speak(random.choice(self.open_ack).format(app=app_name))
            return True
        except Exception as e:
            print(f"[ERROR] Direct execution failed: {e}")
            self.speak(f"Sorry sir, I couldn't find or open {app_name}")
            return False
    
    def google_search(self, query):
        """Perform Google search"""
        try:
            print(f"[SEARCH] Searching Google for: {query}")
            search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}"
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
        
        # Remove wake word if present
        original_command = command
        for wake_word in self.wake_words:
            if wake_word in command:
                command = command.replace(wake_word, '').strip()
                print(f"[RETRY] Removed wake word '{wake_word}': '{command}'")
        
        if not command:
            print("[WARNING] Command empty after removing wake word")
            # --- IMPROVEMENT ---
            # The greeting was already spoken in the main loop,
            # so we just return True to continue listening.
            return True
        
        print(f"[SUCCESS] Final command to process: '{command}'")
        
        # Greeting commands
        if any(word in command for word in ['hello', 'hi', 'hey']):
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
            if self.open_application(app_name):
                self.speak(random.choice(self.confirmations))
        
        # Search commands
        elif command.startswith(('search ', 'google ', 'look up ')):
            print("[SEARCH] Search command detected")
            query = command.replace('search ', '').replace('google ', '').replace('look up ', '').strip()
            print(f"[TARGET] Search query: '{query}'")
            if self.google_search(query):
                self.speak(random.choice(self.confirmations))
        
        elif command.startswith(('what is ', 'who is ', 'when is ', 'where is ', 'how to ')):
            print("[QUESTION] Question detected")
            if self.google_search(command):
                self.speak(random.choice(self.confirmations))
        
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
        
        elif 'lock computer' in command or 'lock screen' in command:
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
                # Simple evaluation (be careful with eval in production)
                result = eval(expression)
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
    
    def start_assistant(self):
        """Start the voice assistant"""
        
        try:
            while True:
                command = self.listen_for_command()
                
                if command:
                    print(f"[TARGET] Received command: '{command}'")
                    sys.stdout.flush()
                    # Check for wake word
                    has_wake_word = any(wake_word in command for wake_word in self.wake_words)
                    
                    if has_wake_word:
                        print("[SUCCESS] Wake word detected!")
                        sys.stdout.flush()
                        # --- IMPROVEMENT ---
                        # Respond to wake word immediately
                        self.speak(random.choice(self.greetings))
                        
                        if not self.process_command(command):
                            break
                        self.conversation_mode = True
                        
                        # Set conversation timeout
                        def reset_conversation():
                            time.sleep(30)
                            self.conversation_mode = False
                            print("[TIMER] Conversation mode timeout")
                            sys.stdout.flush()
                        
                        threading.Thread(target=reset_conversation, daemon=True).start()
                    
                    elif self.conversation_mode:
                        print("[TALK] Conversation mode active")
                        sys.stdout.flush()
                        if not self.process_command(command):
                            break
                    else:
                        print(f"[WARNING] No wake word detected in: '{command}'")
                        sys.stdout.flush()
                        print(f"[LIGHT] Wake words are: {self.wake_words}")
                        sys.stdout.flush()
                
        except KeyboardInterrupt:
            print("\n[STOP] Keyboard interrupt detected")
            sys.stdout.flush()
            self.speak("Goodbye sir. Jarvis shutting down.")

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
    """Main function"""
    print("[ROBOT] Enhanced Jarvis Voice Assistant - Iron Man Experience")
    sys.stdout.flush()
    print("=" * 60)
    sys.stdout.flush()
    
    # --- IMPROVEMENT ---
    # Mock Settings class to fix ImportError and allow standalone execution
    class Settings:
        pass
        
    # Create settings instance
    settings = Settings()
    
    try:
        assistant = JarvisVoiceAssistant()
        
        print("\n[DOC] Voice Commands You Can Use:")
        sys.stdout.flush()
        print("=" * 40)
        sys.stdout.flush()
        print("[TARGET] Wake Words: 'Hey Jarvis', 'Jarvis', 'OK Jarvis', 'Hello Jarvis'")
        sys.stdout.flush()
        print("\n[TALK] Conversation:")
        print("   • Hello, Hi, Hey")
        print("   • How are you?")
        print("   • What's your name?")
        print("   • Thank you")
        print("\n[PHONE] Applications:")
        print("   • Open [app name] (calculator, notepad, gallery, etc.)")
        print("   • Launch [app name]")
        print("   • Start [app name]")
        print("\n[SEARCH] Search & Questions:")
        print("   • Search [query]")
        print("   • Google [query]")
        print("   • What is [question]?")
        print("   • Who is [person]?")
        print("   • How to [task]?")
        print("\n[TIME] Information:")
        print("   • What time is it?")
        print("   • What's the date?")
        print("   • Battery status")
        print("   • System status")
        print("\n[MUSIC] Media Control:")
        print("   • Play music / Pause music")
        print("   • Next song / Previous song")
        print("   • Volume up / Volume down / Mute")
        print("\n[COMPUTER] Computer Control:")
        print("   • Take screenshot")
        print("   • Lock computer")
        print("\n[GAME] Fun Commands:")
        print("   • Tell me a joke")
        print("   • Flip a coin")
        print("   • Roll a dice")
        print("   • Calculate [expression]")
        print("\n[QUESTION] Help: 'Help' or 'What can you do?'")
        print("[DOOR] Exit: 'Goodbye', 'Exit', 'Shut down'")
        
        print("\n[ROBOT] Starting Jarvis...")
        sys.stdout.flush()
        print("[SPEAKER] Say 'Hey Jarvis' followed by your command")
        sys.stdout.flush()
        print("[STOP] Press Ctrl+C to stop")
        sys.stdout.flush()
        print("=" * 60)
        sys.stdout.flush()
        
        assistant.start_assistant()
        
    except Exception as e:
        print(f"[ERROR] Fatal error: {e}")
        sys.stdout.flush()
        import traceback
        traceback.print_exc()
        sys.stdout.flush()

if __name__ == "__main__":
    main()