"""Convert the trained PyTorch weights to a NumPy file."""

from pathlib import Path

import numpy as np
import torch

BASE_DIR = Path(__file__).resolve().parent


def main():
    state = torch.load(BASE_DIR / "digit_cnn.pt", map_location="cpu", weights_only=True)
    np.savez(BASE_DIR / "digit_cnn.npz",
             **{name: tensor.numpy() for name, tensor in state.items()})
    print("Saved digit_cnn.npz")


if __name__ == "__main__":
    main()
