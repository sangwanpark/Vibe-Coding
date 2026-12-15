"""Convert a drawn image into the MNIST 28x28 format."""

import numpy as np
from PIL import Image


def preprocess(image):
    """Take a grayscale image (white on black) and return a 28x28 float array.

    Returns None when nothing has been drawn.
    """
    # Crop to the area that contains ink
    bbox = image.getbbox()
    if bbox is None:
        return None
    digit = image.crop(bbox)

    # Scale the longer side to 20 pixels, keeping the aspect ratio (as in MNIST)
    ratio = 20 / max(digit.size)
    size = (max(1, round(digit.width * ratio)), max(1, round(digit.height * ratio)))
    digit = digit.resize(size, Image.LANCZOS)

    # Place the digit so its center of mass is at the center of 28x28
    pixels = np.asarray(digit, dtype=np.float32)
    total = pixels.sum()
    ys, xs = np.indices(pixels.shape)
    center_x = (xs * pixels).sum() / total
    center_y = (ys * pixels).sum() / total
    left = int(np.clip(round(float(13.5 - center_x)), 0, 28 - digit.width))
    top = int(np.clip(round(float(13.5 - center_y)), 0, 28 - digit.height))

    canvas = Image.new("L", (28, 28), 0)
    canvas.paste(digit, (left, top))
    return np.asarray(canvas, dtype=np.float32) / 255.0
