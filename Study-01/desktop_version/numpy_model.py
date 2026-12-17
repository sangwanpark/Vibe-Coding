"""NumPy-only inference for DigitCNN, used by the executable."""

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

# MNIST normalization values, must match model.py
MEAN = 0.1307
STD = 0.3081


def conv_relu_pool(x, weight, bias):
    """3x3 convolution (padding 1), ReLU, then 2x2 max pooling."""
    padded = np.pad(x, ((0, 0), (0, 0), (1, 1), (1, 1)))
    # windows shape: (batch, in_channels, height, width, 3, 3)
    windows = sliding_window_view(padded, (3, 3), axis=(2, 3))
    out = np.tensordot(windows, weight, axes=([1, 4, 5], [1, 2, 3]))
    out = out.transpose(0, 3, 1, 2) + bias[None, :, None, None]
    out = np.maximum(out, 0)

    n, channels, height, width = out.shape
    return out.reshape(n, channels, height // 2, 2, width // 2, 2).max(axis=(3, 5))


class NumpyDigitCNN:
    def __init__(self, weights_path):
        with np.load(weights_path) as data:
            self.weights = {name: data[name] for name in data.files}

    def predict(self, images):
        """Take (batch, 28, 28) images in 0..1 and return digit probabilities."""
        w = self.weights
        x = (images[:, None].astype(np.float32) - MEAN) / STD
        x = conv_relu_pool(x, w["features.0.weight"], w["features.0.bias"])
        x = conv_relu_pool(x, w["features.3.weight"], w["features.3.bias"])
        x = x.reshape(len(x), -1)
        x = np.maximum(x @ w["classifier.1.weight"].T + w["classifier.1.bias"], 0)
        # Dropout is only active during training, so it is skipped here
        logits = x @ w["classifier.4.weight"].T + w["classifier.4.bias"]

        exp = np.exp(logits - logits.max(axis=1, keepdims=True))
        return exp / exp.sum(axis=1, keepdims=True)
