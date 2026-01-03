class Settings:
    """Simple settings class for the voice assistant"""
    
    def __init__(self):
        self.debug = True
        self.language = "en-US"
        self.voice_rate = 160
        self.voice_volume = 0.9
        self.wake_words = ['jarvis', 'hey jarvis', 'ok jarvis', 'hello jarvis']