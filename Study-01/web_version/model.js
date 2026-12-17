// DigitCNN inference in plain JavaScript.
// Mirrors desktop_version/numpy_model.py; weights come from weights.js.
"use strict";

// MNIST normalization values, must match model.py
const MEAN = 0.1307;
const STD = 0.3081;

function decodeFloat32(base64) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new Float32Array(bytes.buffer);
}

// 3x3 convolution (padding 1), ReLU, then 2x2 max pooling.
// input: channels x size x size, weight: outChannels x inChannels x 3 x 3
function convReluPool(input, inChannels, size, weight, bias) {
  const outChannels = bias.length;
  const half = size / 2;
  const output = new Float32Array(outChannels * half * half);
  const conv = new Float32Array(size * size);

  for (let out = 0; out < outChannels; out++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = bias[out];
        for (let c = 0; c < inChannels; c++) {
          const inputBase = c * size * size;
          const weightBase = (out * inChannels + c) * 9;
          for (let ky = 0; ky < 3; ky++) {
            const iy = y + ky - 1;
            if (iy < 0 || iy >= size) continue;
            for (let kx = 0; kx < 3; kx++) {
              const ix = x + kx - 1;
              if (ix < 0 || ix >= size) continue;
              sum += input[inputBase + iy * size + ix] * weight[weightBase + ky * 3 + kx];
            }
          }
        }
        conv[y * size + x] = Math.max(sum, 0);
      }
    }

    for (let y = 0; y < half; y++) {
      for (let x = 0; x < half; x++) {
        const i = 2 * y * size + 2 * x;
        output[out * half * half + y * half + x] =
          Math.max(conv[i], conv[i + 1], conv[i + size], conv[i + size + 1]);
      }
    }
  }
  return output;
}

// Fully connected layer; weight is outSize x inSize
function linear(input, weight, bias, relu) {
  const output = new Float32Array(bias.length);
  for (let out = 0; out < bias.length; out++) {
    let sum = bias[out];
    const base = out * input.length;
    for (let i = 0; i < input.length; i++) sum += input[i] * weight[base + i];
    output[out] = relu ? Math.max(sum, 0) : sum;
  }
  return output;
}

function softmax(logits) {
  const max = Math.max(...logits);
  const exp = logits.map((value) => Math.exp(value - max));
  const total = exp.reduce((a, b) => a + b, 0);
  return exp.map((value) => value / total);
}

class DigitCNN {
  constructor(weights) {
    this.weights = {};
    for (const [name, tensor] of Object.entries(weights)) {
      this.weights[name] = decodeFloat32(tensor.data);
    }
  }

  // image: 28x28 Uint8Array (0-255). Returns 10 probabilities for digits 0-9.
  predict(image) {
    const w = this.weights;
    let x = Float32Array.from(image, (value) => (value / 255 - MEAN) / STD);
    x = convReluPool(x, 1, 28, w["features.0.weight"], w["features.0.bias"]);
    x = convReluPool(x, 32, 14, w["features.3.weight"], w["features.3.bias"]);
    x = linear(x, w["classifier.1.weight"], w["classifier.1.bias"], true);
    // Dropout is only active during training, so it is skipped here
    const logits = linear(x, w["classifier.4.weight"], w["classifier.4.bias"], false);
    return softmax(logits);
  }
}
