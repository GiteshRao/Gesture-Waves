import unittest
from unittest.mock import Mock, patch
from voice import JarvisVoiceAssistant, calculate


class VoiceTests(unittest.TestCase):
    def setUp(self):
        self.jarvis = JarvisVoiceAssistant.__new__(JarvisVoiceAssistant)
        self.jarvis.follow_until = 0
        self.jarvis.speak = Mock()
        self.jarvis.open_application = Mock()
        self.jarvis.google_search = Mock()
        mute = patch("builtins.print")
        mute.start()
        self.addCleanup(mute.stop)

    def test_combined_wake(self):
        self.jarvis.handle_phrase("Hey Jarvis, please open Calculator.")
        self.jarvis.open_application.assert_called_once_with("calculator")
        self.jarvis.speak.assert_not_called()

    def test_background(self):
        self.jarvis.handle_phrase("they said Jarvis open calculator")
        self.jarvis.open_application.assert_not_called()

    def test_time_is_local(self):
        self.jarvis.handle_phrase("Okay Jarvis, what is the time?")
        self.jarvis.google_search.assert_not_called()
        self.jarvis.speak.assert_called_once()

    def test_search(self):
        self.jarvis.handle_phrase("Jarvis search for history of chips")
        self.jarvis.google_search.assert_called_once_with("history of chips")

    def test_follow_up(self):
        with patch("voice.time.monotonic",return_value=100) as clock:
            self.jarvis.handle_phrase("Hello Jarvis")
            clock.return_value = 125
            self.jarvis.handle_phrase("open notepad")
            clock.return_value = 150
            self.jarvis.handle_phrase("open calculator")
            clock.return_value = 181
            self.jarvis.handle_phrase("open paint")
        self.assertEqual(self.jarvis.open_application.call_count,2)

    def test_stop(self):
        self.assertFalse(self.jarvis.handle_phrase("Jarvis stop listening"))

    def test_math(self):
        self.assertEqual(calculate("12 plus 4 times 3"),24)
        with self.assertRaises(ValueError):
            calculate("print(123)")

    def test_one_calibration(self):
        self.jarvis.microphone = unittest.mock.MagicMock()
        self.jarvis.recognizer = Mock()
        self.jarvis.listen_for_command = Mock(side_effect=[None,"Jarvis stop listening"])
        self.jarvis.start_assistant()
        self.jarvis.recognizer.adjust_for_ambient_noise.assert_called_once()


if __name__ == "__main__":
    unittest.main()
