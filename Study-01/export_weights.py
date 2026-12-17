"""Convert the trained PyTorch weights to a NumPy file."""

from pathlib import Path

import numpy as np
import torch

BASE_DIR = Path(__file__).resolve().parent
# The desktop executable bundles this file
OUTPUT_PATH = BASE_DIR / "desktop_version" / "digit_cnn.npz"


def main():
    state = torch.load(BASE_DIR / "digit_cnn.pt", map_location="cpu", weights_only=True)
    np.savez(OUTPUT_PATH, **{name: tensor.numpy() for name, tensor in state.items()})
    print(f"Saved {OUTPUT_PATH.relative_to(BASE_DIR)}")


if __name__ == "__main__":
    main()
