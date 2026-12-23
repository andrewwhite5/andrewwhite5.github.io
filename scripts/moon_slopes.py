"""Make the picture that shades the Moon's craters, from NASA's elevation map.

Download ldem_16_uint.tif (33 MB) from https://svs.gsfc.nasa.gov/4720, then run:
    python scripts/moon_slopes.py ldem_16_uint.tif moon-slopes.bmp
and save the result as src/images/moon-slopes.jpg.

The top half holds how steeply the ground rises toward the east, and the bottom half toward the north.
Middle gray is flat, and black and white are slopes of 0.35 (about 19 degrees) down and up.
"""
import struct
import sys

import numpy as np

WIDTH, HEIGHT = 5760, 2880  # 16 pixels per degree
RADIUS = 1_737_400  # meters
STEEPEST = 0.35


def slopes(height):
    """East and north slopes of a map of heights in meters. Its rows run from north to south."""
    rows, columns = height.shape
    step = np.pi * RADIUS / rows  # meters between rows
    latitude = (0.5 - (np.arange(rows) + 0.5) / rows) * np.pi
    across = step * np.maximum(np.cos(latitude), 0.05)[:, None]  # columns get closer together toward the poles
    east = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) / (2 * across)
    north = -np.gradient(height, step, axis=0)
    return east, north


def main(source, target):
    with open(source, "rb") as file:
        data = file.read()
    # The file is uncompressed, so the heights are one block. They are in half-meters.
    height = np.frombuffer(data, "<u2", WIDTH * HEIGHT, offset=8).reshape(HEIGHT, WIDTH) / 2
    height = height.reshape(HEIGHT // 3, 3, WIDTH // 3, 3).mean(axis=(1, 3))  # a third of the size is plenty on screen
    both = np.vstack(slopes(height))
    gray = np.round(127.5 + 127.5 * np.clip(both / STEEPEST, -1, 1)).astype(np.uint8)
    rows, columns = gray.shape
    pixels = np.repeat(gray[::-1, :, None], 3, axis=2).tobytes()  # BMP rows run from the bottom up
    with open(target, "wb") as file:
        file.write(struct.pack("<2sIHHI", b"BM", 54 + len(pixels), 0, 0, 54))
        file.write(struct.pack("<IiiHHIIiiII", 40, columns, rows, 1, 24, 0, len(pixels), 2835, 2835, 0, 0))
        file.write(pixels)
    print(f"{columns} x {rows}, steeper than the limit: {np.mean(np.abs(both) > STEEPEST):.2%}")


if __name__ == "__main__":
    main(*sys.argv[1:])
