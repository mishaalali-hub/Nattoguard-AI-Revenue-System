
import test from "node:test";
import assert from "node:assert/strict";

const endpoint =
  process.env.NATTOGUARD_TEST_URL ??
  "http://127.0.0.1:3000/api/analyze";

const validSession = {
  Administrative: 0,
  Administrative_Duration: 0.0,
  Informational: 0,
  Informational_Duration: 0.0,
  ProductRelated: 5,
  ProductRelated_Duration: 240.0,
  SpecialDay: 0.0,
  Month: "Feb",
  OperatingSystems: 1,
  Browser: 1,
  Region: 1,
  TrafficType: 1,
  VisitorType: "Returning_Visitor",
  Weekend: false,
};

async function post(body, contentType = "application/json") {
  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": contentType,
    },
    body,
    signal: AbortSignal.timeout(20000),
  });
}

test("Valid session returns real AI analysis", async () => {
  const response = await post(
    JSON.stringify(validSession)
  );

  const raw = await response.text();

  assert.equal(response.status, 200, raw);

  const result = JSON.parse(raw);

  const prediction = result.purchase_prediction;
  const segmentation = result.segmentation;
  const decision = result.decision;

  assert.ok(prediction);
  assert.ok(segmentation);
  assert.ok(decision);

  assert.ok(
    prediction.purchase_probability >= 0 &&
    prediction.purchase_probability <= 1
  );

  assert.ok([
    "Low Engagement Browsers",
    "Moderate Engagement Browsers",
    "High Engagement Browsers",
  ].includes(segmentation.behavior_segment));

  assert.match(decision.priority, /^P[1-4] - /);
  assert.equal(decision.requires_human_review, true);

  console.log(
    "Purchase probability:",
    prediction.purchase_probability
  );
  console.log(
    "Segment:",
    segmentation.behavior_segment
  );
  console.log(
    "Priority:",
    decision.priority
  );
});

test("Missing feature is rejected", async () => {
  const invalid = { ...validSession };
  delete invalid.ProductRelated;

  const response = await post(JSON.stringify(invalid));

  assert.equal(response.status, 422);
});

test("Unknown feature is rejected", async () => {
  const invalid = {
    ...validSession,
    UnknownFeature: 123,
  };

  const response = await post(JSON.stringify(invalid));

  assert.equal(response.status, 422);
});

test("Malformed JSON is rejected", async () => {
  const response = await post("{");

  assert.equal(response.status, 400);
});

test("Unsupported content type is rejected", async () => {
  const response = await post(
    JSON.stringify(validSession),
    "text/plain"
  );

  assert.equal(response.status, 415);
});

test("Oversized requests are rejected", async () => {
  const response = await post("x".repeat(9000));

  assert.equal(response.status, 413);
});
