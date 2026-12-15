"""Download MNIST, train the CNN and save the weights."""

import gzip
import math
import urllib.request
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

from model import MEAN, STD, DigitCNN

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODEL_PATH = BASE_DIR / "digit_cnn.pt"
MIRROR = "https://ossci-datasets.s3.amazonaws.com/mnist/"

EPOCHS = 8
BATCH_SIZE = 128


def load_idx(name):
    """Download one MNIST file if needed and return it as a numpy array."""
    DATA_DIR.mkdir(exist_ok=True)
    path = DATA_DIR / name
    if not path.exists():
        print(f"Downloading {name} ...")
        # Download to a temporary file so an interrupted run leaves no broken file
        temp_path = path.with_suffix(".part")
        urllib.request.urlretrieve(MIRROR + name, temp_path)
        temp_path.replace(path)

    with gzip.open(path, "rb") as f:
        raw = f.read()
    # IDX format: byte 4 is the number of dimensions, then 4 bytes per dimension size
    ndim = raw[3]
    shape = [int.from_bytes(raw[4 + 4 * i:8 + 4 * i], "big") for i in range(ndim)]
    return np.frombuffer(raw, dtype=np.uint8, offset=4 + 4 * ndim).reshape(shape).copy()


def load_split(prefix):
    images = torch.from_numpy(load_idx(f"{prefix}-images-idx3-ubyte.gz"))
    labels = torch.from_numpy(load_idx(f"{prefix}-labels-idx1-ubyte.gz"))
    return images.unsqueeze(1).float() / 255.0, labels.long()


def augment(images):
    """Randomly rotate, scale and shift a batch of images."""
    # Mouse writing is often more crooked than MNIST, so train on distorted images
    n = images.size(0)
    angle = (torch.rand(n) * 2 - 1) * math.radians(15)
    scale = 1 + (torch.rand(n) * 2 - 1) * 0.15
    theta = torch.zeros(n, 2, 3)
    theta[:, 0, 0] = torch.cos(angle) / scale
    theta[:, 0, 1] = -torch.sin(angle) / scale
    theta[:, 1, 0] = torch.sin(angle) / scale
    theta[:, 1, 1] = torch.cos(angle) / scale
    theta[:, :, 2] = (torch.rand(n, 2) * 2 - 1) * 0.15
    grid = F.affine_grid(theta, images.size(), align_corners=False)
    return F.grid_sample(images, grid, align_corners=False)


def evaluate(model, images, labels):
    model.eval()
    correct = 0
    with torch.no_grad():
        for x, y in zip(images.split(1000), labels.split(1000)):
            correct += (model((x - MEAN) / STD).argmax(1) == y).sum().item()
    return correct / len(labels)


def main():
    torch.manual_seed(42)
    train_x, train_y = load_split("train")
    test_x, test_y = load_split("t10k")

    model = DigitCNN()
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
    # Lower the learning rate over time to stabilize accuracy
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, EPOCHS)
    loss_fn = nn.CrossEntropyLoss()

    for epoch in range(1, EPOCHS + 1):
        model.train()
        total_loss = 0.0
        for index in torch.randperm(len(train_y)).split(BATCH_SIZE):
            x = (augment(train_x[index]) - MEAN) / STD
            loss = loss_fn(model(x), train_y[index])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * len(index)
        scheduler.step()
        accuracy = evaluate(model, test_x, test_y)
        print(f"Epoch {epoch}/{EPOCHS}  loss={total_loss / len(train_y):.4f}  "
              f"test_accuracy={accuracy:.4f}", flush=True)

    torch.save(model.state_dict(), MODEL_PATH)
    print(f"Saved model to {MODEL_PATH.name}")


if __name__ == "__main__":
    main()
