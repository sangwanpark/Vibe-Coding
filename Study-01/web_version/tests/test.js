// Compare the JavaScript preprocessing and model with the Python reference results.
"use strict";

function decodeUint8(base64) {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function argmax(values) {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
  return best;
}

function runTests() {
  const model = new DigitCNN(DIGIT_CNN_WEIGHTS);
  const results = [];
  const check = (name, passed, detail) => results.push({ name, passed, detail });

  // 1. LANCZOS resize must match Pillow exactly for every shape
  let sameResize = 0;
  const resizeFailures = [];
  for (const { size, newSize, source, expected } of TEST_FIXTURES.resizes) {
    const actual = resizeLanczos(decodeUint8(source), size[0], size[1], newSize[0], newSize[1]);
    const reference = decodeUint8(expected);
    if (actual.length === reference.length && actual.every((v, i) => v === reference[i])) sameResize++;
    else resizeFailures.push(`${size.join("x")}->${newSize.join("x")}`);
  }
  check("Resize matches Pillow", resizeFailures.length === 0,
        `${sameResize}/${TEST_FIXTURES.resizes.length} shapes identical ${resizeFailures.join(" ")}`);

  // 2. Preprocessing: the same drawing must give exactly the same 28x28 pixels
  const size = TEST_FIXTURES.canvasSize;
  let samePixels = 0;
  let worstDiff = 0;
  let sameDrawingPrediction = 0;
  for (const drawing of TEST_FIXTURES.drawings) {
    const image = preprocess(decodeUint8(drawing.canvas), size, size);
    const expected = decodeUint8(drawing.image);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff = Math.max(diff, Math.abs(image[i] - expected[i]));
    worstDiff = Math.max(worstDiff, diff);
    if (diff === 0) samePixels++;
    if (argmax(model.predict(image)) === argmax(decodeFloat32(drawing.probs))) sameDrawingPrediction++;
  }
  const drawingCount = TEST_FIXTURES.drawings.length;
  check("Preprocessing matches Python", samePixels === drawingCount,
        `${samePixels}/${drawingCount} drawings identical, largest pixel difference ${worstDiff}`);
  check("Drawings predicted like Python", sameDrawingPrediction === drawingCount,
        `${sameDrawingPrediction}/${drawingCount}`);

  // 3. Model: MNIST test images must get the same predictions as PyTorch
  const { count, labels } = TEST_FIXTURES.mnist;
  const images = decodeUint8(TEST_FIXTURES.mnist.images);
  const expectedProbs = decodeFloat32(TEST_FIXTURES.mnist.probs);
  let samePrediction = 0;
  let correct = 0;
  let worstProbDiff = 0;
  const started = performance.now();
  for (let n = 0; n < count; n++) {
    const probs = model.predict(images.subarray(n * 784, (n + 1) * 784));
    const expected = expectedProbs.subarray(n * 10, (n + 1) * 10);
    for (let d = 0; d < 10; d++) worstProbDiff = Math.max(worstProbDiff, Math.abs(probs[d] - expected[d]));
    if (argmax(probs) === argmax(expected)) samePrediction++;
    if (argmax(probs) === labels[n]) correct++;
  }
  const msPerImage = (performance.now() - started) / count;
  check("MNIST predictions match PyTorch", samePrediction === count,
        `${samePrediction}/${count}, largest probability difference ${worstProbDiff.toExponential(2)}`);
  check("Probabilities match PyTorch", worstProbDiff < 1e-4, `largest difference ${worstProbDiff.toExponential(2)}`);
  check("Accuracy on these MNIST images", correct / count >= 0.98,
        `${((correct / count) * 100).toFixed(2)}%, ${msPerImage.toFixed(1)} ms per image`);

  // 4. Empty canvas is reported as nothing drawn
  check("Empty canvas returns null", preprocess(new Uint8Array(size * size), size, size) === null, "");

  return results;
}

const log = document.getElementById("log");
try {
  const results = runTests();
  window.testResults = results;
  log.innerHTML = results
    .map((r) => `<span class="${r.passed ? "pass" : "fail"}">${r.passed ? "PASS" : "FAIL"}</span> ${r.name}  ${r.detail}`)
    .join("\n");
} catch (error) {
  window.testResults = [{ name: "Test run", passed: false, detail: String(error) }];
  log.innerHTML = `<span class="fail">ERROR</span> ${error}`;
}
