"""Drawing window that recognizes a handwritten digit (PyTorch, for development)."""

import sys
import tkinter as tk
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageDraw, ImageTk

# The model definition and trained weights are shared and live in the parent folder
PROJECT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_DIR))

from model import MEAN, STD, DigitCNN  # noqa: E402
from preprocess import preprocess  # noqa: E402

MODEL_PATH = PROJECT_DIR / "digit_cnn.pt"
CANVAS_SIZE = 280
PEN_WIDTH = 20


class DigitApp:
    def __init__(self, root, model):
        self.root = root
        self.model = model
        self.last_point = None
        self.preview_photo = None
        root.title("Handwritten Digit Recognizer")
        root.resizable(False, False)

        self.canvas = tk.Canvas(root, width=CANVAS_SIZE, height=CANVAS_SIZE,
                                bg="black", cursor="crosshair", highlightthickness=0)
        self.canvas.grid(row=0, column=0, rowspan=4, padx=10, pady=10)
        self.canvas.bind("<ButtonPress-1>", self.start_stroke)
        self.canvas.bind("<B1-Motion>", self.draw)
        self.canvas.bind("<ButtonRelease-1>", lambda event: self.recognize())

        self.result_label = tk.Label(root, text="?", font=("Segoe UI", 64), width=4)
        self.result_label.grid(row=0, column=1, columnspan=2)
        self.detail_label = tk.Label(root, text="Draw a digit (0-9)",
                                     font=("Consolas", 12), height=4)
        self.detail_label.grid(row=1, column=1, columnspan=2)
        # Enlarged view of the 28x28 image the model actually sees
        self.preview_label = tk.Label(root)
        self.preview_label.grid(row=2, column=1, columnspan=2)

        tk.Button(root, text="Recognize", width=10,
                  command=self.recognize).grid(row=3, column=1, padx=5, pady=10)
        tk.Button(root, text="Clear", width=10,
                  command=self.clear).grid(row=3, column=2, padx=5, pady=10)

        self.new_image()

    def new_image(self):
        # The Tk canvas cannot be read back, so draw the same strokes on a PIL image
        self.image = Image.new("L", (CANVAS_SIZE, CANVAS_SIZE), 0)
        self.painter = ImageDraw.Draw(self.image)
        self.show_preview(np.zeros((28, 28), dtype=np.float32))

    def start_stroke(self, event):
        self.last_point = (event.x, event.y)
        self.draw(event)

    def draw(self, event):
        x, y = event.x, event.y
        x0, y0 = self.last_point
        radius = PEN_WIDTH // 2
        self.canvas.create_line(x0, y0, x, y, fill="white", width=PEN_WIDTH,
                                capstyle=tk.ROUND)
        self.canvas.create_oval(x - radius, y - radius, x + radius, y + radius,
                                fill="white", outline="white")
        self.painter.line((x0, y0, x, y), fill=255, width=PEN_WIDTH)
        self.painter.ellipse((x - radius, y - radius, x + radius, y + radius), fill=255)
        self.last_point = (x, y)

    def show_preview(self, pixels):
        preview = Image.fromarray((pixels * 255).astype(np.uint8))
        self.preview_photo = ImageTk.PhotoImage(preview.resize((84, 84), Image.NEAREST))
        self.preview_label.config(image=self.preview_photo)

    def recognize(self):
        pixels = preprocess(self.image)
        if pixels is None:
            self.result_label.config(text="?")
            self.detail_label.config(text="Nothing drawn yet")
            return

        self.show_preview(pixels)
        x = (torch.from_numpy(pixels.copy())[None, None] - MEAN) / STD
        with torch.no_grad():
            probs = torch.softmax(self.model(x), dim=1)[0]
        top = probs.topk(3)
        self.result_label.config(text=str(top.indices[0].item()))
        self.detail_label.config(text="\n".join(
            f"{digit}: {prob:6.1%}"
            for prob, digit in zip(top.values.tolist(), top.indices.tolist())))

    def clear(self):
        self.canvas.delete("all")
        self.new_image()
        self.result_label.config(text="?")
        self.detail_label.config(text="Draw a digit (0-9)")


def main():
    if not MODEL_PATH.exists():
        raise SystemExit("Model file not found. Run 'python train.py' first.")
    model = DigitCNN()
    model.load_state_dict(torch.load(MODEL_PATH, map_location="cpu", weights_only=True))
    model.eval()

    root = tk.Tk()
    DigitApp(root, model)
    root.mainloop()


if __name__ == "__main__":
    main()
