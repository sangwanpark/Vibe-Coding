"""CNN model for handwritten digit recognition."""

from torch import nn

# MNIST normalization values, shared by training and inference
MEAN = 0.1307
STD = 0.3081


class DigitCNN(nn.Module):
    def __init__(self):
        super().__init__()
        # Feature extractor: 28x28 -> 14x14 -> 7x7
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),
        )
        # Classifier: outputs one score for each digit 0-9
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(64 * 7 * 7, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, 10),
        )

    def forward(self, x):
        return self.classifier(self.features(x))
