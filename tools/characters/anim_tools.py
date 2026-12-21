"""Smooth clip baking shared by the founders and the rooster.

Clips are written as key poses (or as a function of time) and baked onto
every frame. Two things make the motion smoother than keying poses directly:

1. Key poses are joined with a monotone cubic curve: no overshoot, holds stay
   still, and the curve passes through each key with a matching speed on
   either side, so there are no sudden starts and stops between keys.
2. Overlapping action: each bone samples the motion a few frames late, more
   for bones further from the body's centre (spine, then neck, then head;
   upper arm, then forearm, then hand). Movement rolls out through the body
   instead of every joint starting and stopping together.
"""
import numpy as np


def _channels(pose, bone):
    p = pose.get(bone, {})
    rot = list(p.get("rot", (0, 0, 0)))
    loc = list(p.get("loc", (0, 0, 0)))
    sc = p.get("scale", 1.0)
    sc = [sc] * 3 if np.isscalar(sc) else list(sc)
    return rot, loc, sc


class Spline:
    """Monotone cubic through key poses. keys: [(frame, pose), ...]."""

    def __init__(self, keys, loop=False):
        keys = sorted(keys, key=lambda k: k[0])
        self.frames = np.array([k[0] for k in keys], dtype=float)
        self.loop = loop
        self.bones = sorted(set().union(*[set(p) for _, p in keys]))
        self.has_loc = {b: any("loc" in p.get(b, {}) for _, p in keys) for b in self.bones}
        self.has_scale = {b: any("scale" in p.get(b, {}) for _, p in keys) for b in self.bones}
        rows = []
        for _, pose in keys:
            row = []
            for b in self.bones:
                rot, loc, sc = _channels(pose, b)
                row += rot + loc + sc
            rows.append(row)
        self.values = np.array(rows, dtype=float)
        self.tangents = self._tangents()

    def _tangents(self):
        f, v = self.frames, self.values
        n = len(f)
        m = np.zeros_like(v)
        if n < 2:
            return m
        d = np.diff(v, axis=0) / np.diff(f)[:, None]       # slope of each span
        for k in range(n):
            if 0 < k < n - 1:
                left, right = d[k - 1], d[k]
                span = f[k + 1] - f[k - 1]
                t = (v[k + 1] - v[k - 1]) / span
            elif self.loop:
                left, right = d[-1], d[0]
                span = (f[1] - f[0]) + (f[-1] - f[-2])
                t = (v[1] - v[-2]) / span
            else:
                m[k] = 0.0                                  # ease in and out at the ends
                continue
            same = (left * right) > 0                       # extremes and holds get zero speed
            limit = 3.0 * np.minimum(abs(left), abs(right))
            m[k] = np.where(same, np.clip(t, -limit, limit), 0.0)
        return m

    def __call__(self, t):
        f = self.frames
        if self.loop:
            t = f[0] + (t - f[0]) % (f[-1] - f[0])
        else:
            t = min(max(t, f[0]), f[-1])
        i = int(np.clip(np.searchsorted(f, t, side="right") - 1, 0, len(f) - 2))
        h = f[i + 1] - f[i]
        u = (t - f[i]) / h
        h00, h10 = 2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u
        h01, h11 = -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2
        row = (h00 * self.values[i] + h10 * h * self.tangents[i]
               + h01 * self.values[i + 1] + h11 * h * self.tangents[i + 1])
        pose = {}
        for j, b in enumerate(self.bones):
            c = row[j * 9:(j + 1) * 9]
            entry = {"rot": tuple(c[0:3])}
            if self.has_loc[b]:
                entry["loc"] = tuple(c[3:6])
            if self.has_scale[b]:
                entry["scale"] = tuple(c[6:9])
            pose[b] = entry
        return pose


def bake(anim, name, motion, length, lag=None, step=1):
    """Key a clip from frame 0 to `length` with per-bone delay.

    motion(t) returns a pose for any time t in frames. For a loop it must
    repeat every `length` frames, and the delay then wraps round seamlessly.
    For a one-shot, pass a length a few frames past the last key so delayed
    bones can settle; a Spline holds its first and last poses outside its keys.
    """
    lag = lag or {}
    anim.begin(name)
    cache = {}
    frames = list(range(0, length + 1, step))
    if frames[-1] != length:
        frames.append(length)
    for f in frames:
        sample = motion(f)
        bones = list(sample)
        pose = {}
        for b in bones:
            d = lag.get(b, 0.0)
            if d:
                key = (f, d)
                if key not in cache:
                    cache[key] = motion(f - d)
                pose[b] = cache[key][b]
            else:
                pose[b] = sample[b]
        anim.key(f, pose)
