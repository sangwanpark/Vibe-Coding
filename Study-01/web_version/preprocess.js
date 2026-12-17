// Convert a drawn image into the MNIST 28x28 format.
// Mirrors desktop_version/preprocess.py step by step, including Pillow's LANCZOS
// resize, so the web and desktop versions feed the model the same pixels.
"use strict";

// Pillow resamples 8-bit images with fixed-point coefficients of this precision
const PRECISION_BITS = 32 - 8 - 2;

// Python's round(): halves go to the nearest even number
function roundHalfEven(value) {
  const floor = Math.floor(value);
  const fraction = value - floor;
  if (fraction > 0.5) return floor + 1;
  if (fraction < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

function sinc(x) {
  if (x === 0) return 1;
  x *= Math.PI;
  return Math.sin(x) / x;
}

function lanczos(x) {
  return x >= -3 && x < 3 ? sinc(x) * sinc(x / 3) : 0;
}

// Same as precompute_coeffs + normalize_coeffs_8bpc in Pillow's Resample.c
function resampleCoefficients(inSize, outSize) {
  const scale = inSize / outSize;
  const filterScale = Math.max(scale, 1);
  const support = 3 * filterScale;
  const inverseScale = 1 / filterScale;
  const taps = [];
  for (let i = 0; i < outSize; i++) {
    const center = (i + 0.5) * scale;
    const min = Math.max(Math.trunc(center - support + 0.5), 0);
    const max = Math.min(Math.trunc(center + support + 0.5), inSize);
    const weights = [];
    let total = 0;
    for (let x = min; x < max; x++) {
      const weight = lanczos((x - center + 0.5) * inverseScale);
      weights.push(weight);
      total += weight;
    }
    const fixed = weights.map((weight) => {
      const normalized = total !== 0 ? weight / total : weight;
      const scaled = normalized * (1 << PRECISION_BITS);
      return Math.trunc(normalized < 0 ? scaled - 0.5 : scaled + 0.5);
    });
    taps.push({ min, weights: fixed });
  }
  return taps;
}

function clip8(value) {
  if (value >= 1 << PRECISION_BITS << 8) return 255;
  if (value <= 0) return 0;
  return value >> PRECISION_BITS;
}

function resizeHorizontal(source, width, height, newWidth) {
  if (width === newWidth) return source;
  const output = new Uint8Array(newWidth * height);
  const columns = resampleCoefficients(width, newWidth);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < newWidth; x++) {
      const { min, weights } = columns[x];
      let sum = 1 << (PRECISION_BITS - 1);
      for (let k = 0; k < weights.length; k++) sum += source[y * width + min + k] * weights[k];
      output[y * newWidth + x] = clip8(sum);
    }
  }
  return output;
}

function resizeVertical(source, width, height, newHeight) {
  if (height === newHeight) return source;
  const output = new Uint8Array(width * newHeight);
  const rows = resampleCoefficients(height, newHeight);
  for (let y = 0; y < newHeight; y++) {
    const { min, weights } = rows[y];
    for (let x = 0; x < width; x++) {
      let sum = 1 << (PRECISION_BITS - 1);
      for (let k = 0; k < weights.length; k++) sum += source[(min + k) * width + x] * weights[k];
      output[y * width + x] = clip8(sum);
    }
  }
  return output;
}

// Resize a grayscale image like Image.resize(size, Image.LANCZOS).
// Each pass rounds back to 0-255, so the pass order changes the result.
// Pillow 13 runs the vertical pass first only when the height shrinks by
// more than twice as many pixels as the width (ImagingResampleInner).
function resizeLanczos(source, width, height, newWidth, newHeight) {
  const heightLoss = height - newHeight;
  const verticalFirst = heightLoss > 0 && heightLoss > (width - newWidth) * 2;
  if (verticalFirst) {
    const vertical = resizeVertical(source, width, height, newHeight);
    return resizeHorizontal(vertical, width, newHeight, newWidth).slice();
  }
  const horizontal = resizeHorizontal(source, width, height, newWidth);
  return resizeVertical(horizontal, newWidth, height, newHeight).slice();
}

// Take a grayscale image (white on black, values 0-255) and return the
// 28x28 image as a Uint8Array, or null when nothing has been drawn
function preprocess(gray, width, height) {
  // Crop to the area that contains ink
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (gray[y * width + x] === 0) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return null;

  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  const crop = new Uint8Array(cropWidth * cropHeight);
  for (let y = 0; y < cropHeight; y++) {
    crop.set(gray.subarray((top + y) * width + left, (top + y) * width + right + 1), y * cropWidth);
  }

  // Scale the longer side to 20 pixels, keeping the aspect ratio (as in MNIST)
  const ratio = 20 / Math.max(cropWidth, cropHeight);
  const digitWidth = Math.max(1, roundHalfEven(cropWidth * ratio));
  const digitHeight = Math.max(1, roundHalfEven(cropHeight * ratio));
  const digit = resizeLanczos(crop, cropWidth, cropHeight, digitWidth, digitHeight);

  // Place the digit so its center of mass is at the center of 28x28
  let total = 0, sumX = 0, sumY = 0;
  for (let y = 0; y < digitHeight; y++) {
    for (let x = 0; x < digitWidth; x++) {
      const value = digit[y * digitWidth + x];
      total += value;
      sumX += x * value;
      sumY += y * value;
    }
  }
  // A stroke too thin to survive the resize; the desktop version cannot hit this with its pen width
  if (total === 0) return null;

  const clamp = (value, max) => Math.min(Math.max(value, 0), max);
  const offsetX = clamp(roundHalfEven(13.5 - sumX / total), 28 - digitWidth);
  const offsetY = clamp(roundHalfEven(13.5 - sumY / total), 28 - digitHeight);

  const image = new Uint8Array(28 * 28);
  for (let y = 0; y < digitHeight; y++) {
    image.set(digit.subarray(y * digitWidth, (y + 1) * digitWidth), (offsetY + y) * 28 + offsetX);
  }
  return image;
}
