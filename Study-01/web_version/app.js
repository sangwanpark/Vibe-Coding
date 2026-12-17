// Drawing page that recognizes a handwritten digit.
// Same behavior as desktop_version/exe_app.py.
"use strict";

const PEN_WIDTH = 20;

const pad = document.getElementById("pad");
const padContext = pad.getContext("2d", { willReadFrequently: true });
const preview = document.getElementById("preview");
const previewContext = preview.getContext("2d");
const resultLabel = document.getElementById("result");
const detailLabel = document.getElementById("detail");
const model = new DigitCNN(DIGIT_CNN_WEIGHTS);

let lastPoint = null;

function showPreview(image) {
  const pixels = previewContext.createImageData(28, 28);
  for (let i = 0; i < image.length; i++) {
    pixels.data.set([image[i], image[i], image[i], 255], i * 4);
  }
  previewContext.putImageData(pixels, 0, 0);
}

function clearPad() {
  padContext.fillStyle = "black";
  padContext.fillRect(0, 0, pad.width, pad.height);
  showPreview(new Uint8Array(28 * 28));
  resultLabel.textContent = "?";
  detailLabel.textContent = "Draw a digit (0-9)";
}

// Pointer position in canvas pixels, also when CSS shrinks the canvas on small screens
function pointFrom(event) {
  const rect = pad.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * pad.width) / rect.width,
    y: ((event.clientY - rect.top) * pad.height) / rect.height,
  };
}

function drawSegment(from, to) {
  padContext.strokeStyle = "white";
  padContext.fillStyle = "white";
  padContext.lineWidth = PEN_WIDTH;
  padContext.lineCap = "round";
  padContext.beginPath();
  padContext.moveTo(from.x, from.y);
  padContext.lineTo(to.x, to.y);
  padContext.stroke();
  // A dot on its own, so a single click also leaves a mark
  padContext.beginPath();
  padContext.arc(to.x, to.y, PEN_WIDTH / 2, 0, 2 * Math.PI);
  padContext.fill();
}

// Read the canvas as 0/255 grayscale. Pillow draws the desktop strokes without
// anti-aliasing, so thresholding the soft edges keeps both inputs alike.
function readGray() {
  const { data } = padContext.getImageData(0, 0, pad.width, pad.height);
  const gray = new Uint8Array(pad.width * pad.height);
  for (let i = 0; i < gray.length; i++) gray[i] = data[i * 4] >= 128 ? 255 : 0;
  return gray;
}

function recognize() {
  const image = preprocess(readGray(), pad.width, pad.height);
  if (image === null) {
    resultLabel.textContent = "?";
    detailLabel.textContent = "Nothing drawn yet";
    return;
  }

  showPreview(image);
  const probs = model.predict(image);
  const top = [...probs.keys()].sort((a, b) => probs[b] - probs[a]).slice(0, 3);
  resultLabel.textContent = String(top[0]);
  detailLabel.textContent = top
    .map((digit) => `${digit}: ${(probs[digit] * 100).toFixed(1).padStart(5)}%`)
    .join("\n");
}

pad.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  pad.setPointerCapture(event.pointerId);
  lastPoint = pointFrom(event);
  drawSegment(lastPoint, lastPoint);
});

pad.addEventListener("pointermove", (event) => {
  if (lastPoint === null) return;
  const point = pointFrom(event);
  drawSegment(lastPoint, point);
  lastPoint = point;
});

function endStroke() {
  if (lastPoint === null) return;
  lastPoint = null;
  recognize();
}

pad.addEventListener("pointerup", endStroke);
pad.addEventListener("pointercancel", endStroke);
document.getElementById("recognize").addEventListener("click", recognize);
document.getElementById("clear").addEventListener("click", clearPad);

clearPad();
