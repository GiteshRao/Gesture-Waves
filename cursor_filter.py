"""Frame-rate independent filtering for normalized fingertip coordinates."""
from math import exp, hypot


def margin(speed):
    # Preserve the original 80% active area at the midpoint.
    return .03 + .0014 * speed if speed <= 50 else .10 + .0026 * (speed-50)


class CursorFilter:
    def __init__(self):
        self.position = None
        self.timestamp = None
        self.speed = 0

    def update(self, x, y, width, height, sensitivity, now):
        inset = margin(sensitivity)
        def project(value, size):
            return min(1, max(0, (value-inset)/(1-2*inset))) * (size-1)

        target = project(x, width), project(y, height)
        dt = now-self.timestamp if self.timestamp is not None else 1
        self.timestamp = now
        if self.position is None or dt > .25:
            self.position = target
            self.speed = 0
        else:
            dt = max(.001, dt)
            px, py = self.position
            dx, dy = target[0]-px, target[1]-py
            distance = hypot(dx, dy)
            scale = hypot(width, height)
            # Filter small tremors more heavily. Follow large moves quickly.
            motion = min(1, distance/(scale*.045))
            self.speed += (motion-self.speed)*(1-exp(-dt/.035))
            rate = 7 + 64*self.speed
            gain = 1-exp(-dt*rate)
            if distance > max(.8, scale*.00065):
                self.position = px+gain*dx, py+gain*dy
            elif target[0] in (0,width-1) or target[1] in (0,height-1):
                self.position = target
        return tuple(round(v) for v in self.position)
