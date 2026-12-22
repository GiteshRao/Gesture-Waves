import ctypes


class CameraWindow:
    """A small, draggable monitor that shares the controller's camera frames."""
    def __init__(self, user):
        import tkinter as tk
        previous = user.GetForegroundWindow()
        self.tk = tk
        self.root = root = tk.Tk()
        root.withdraw()
        root.title("GestureWave camera")
        root.overrideredirect(True)
        root.attributes("-topmost", True)
        root.configure(bg="#19152e")
        root.geometry(f"+{max(0, root.winfo_screenwidth()-312)}+48")
        self.status = tk.Label(root, bg="#19152e", fg="#67e8db",
                               font=("Segoe UI", 10, "bold"), anchor="w", padx=8)
        self.status.pack(fill="x")
        self.video = tk.Label(root, bg="#19152e", borderwidth=0)
        self.video.pack(padx=2)
        self.footer = tk.Label(root, text="Drag to move    ·    F9 to stop", bg="#19152e",
                 fg="#ded5ff", font=("Segoe UI", 9))
        self.footer.pack()
        root.bind("<ButtonPress-1>", self.grab)
        root.bind("<B1-Motion>", self.drag)
        root.update_idletasks()
        # Keep keyboard focus in the game, even when moving the preview.
        hwnd = ctypes.c_void_p(user.GetParent(root.winfo_id()))
        self.user, self.hwnd = user, hwnd
        style = user.GetWindowLongW(hwnd, -20)
        user.SetWindowLongW(hwnd, -20, style | 0x08000000 | 0x80)
        # Tk can activate its wrapper before the no-activate style is applied.
        if previous and user.GetForegroundWindow() == hwnd.value:
            user.SetForegroundWindow(ctypes.c_void_p(previous))
        self.last_key = ""
        self.until = 0

    def grab(self, event):
        self.offset = event.x_root - self.root.winfo_x(), event.y_root - self.root.winfo_y()

    def drag(self, event):
        x, y = event.x_root - self.offset[0], event.y_root - self.offset[1]
        self.root.geometry(f"+{x}+{y}")

    def mouse_mode(self, active):
        # WS_EX_LAYERED + WS_EX_TRANSPARENT lets clicks reach the app beneath.
        style = self.user.GetWindowLongW(self.hwnd, -20)
        style = (style | 0x80020) if active else (style & ~0x20)
        self.user.SetWindowLongW(self.hwnd, -20, style)
        self.user.SetLayeredWindowAttributes(self.hwnd, 0, 245 if active else 255, 2)
        self.footer.configure(text="F8 pause   |   F9 stop" if active else
                              "Drag to move   |   F8 resume   |   F9 stop")

    def render(self, cv2, image, text):
        self.status.configure(text=text)
        data = b"P6\n288 216\n255\n" + cv2.cvtColor(image, cv2.COLOR_BGR2RGB).tobytes()
        self.photo = self.tk.PhotoImage(master=self.root, data=data, format="PPM")
        self.video.configure(image=self.photo)
        if self.root.state() == "withdrawn":
            self.root.deiconify()
        self.root.update()


