
/**
 * @vitest-environment jsdom
 *
 * Nattoguard AI Revenue System V2
 * Customer Assistant Automated Tests
 *
 * Uses illustrative, fixed analysis data.
 * No FastAPI or Docker connection required.
 */

import { createElement } from "react";

import {
  afterEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import CustomerAssistant, {
  type AssistantAnalysis,
} from "../src/components/CustomerAssistant";

// =====================================================
// 1. Illustrative Test Data
// =====================================================

const mockAnalysis: AssistantAnalysis = {
  purchase_prediction: {
    purchase_probability: 0.278,
    decision_threshold: 0.2,
    flagged_for_review: true,
  },

  segmentation: {
    cluster_id: 1,
    behavior_segment: "Moderate Engagement Browsers",
  },

  decision: {
    priority: "P2 - Engagement Review",
    suggested_action:
      "Offer product information for human review.",
    rationale:
      "This illustrative session shows moderate engagement.",
    chatbot_route: "product_information",
    requires_human_review: true,
  },
};

// =====================================================
// 2. Test Helpers
// =====================================================

function renderAssistant() {
  return render(
    createElement(CustomerAssistant, {
      analysis: mockAnalysis,
    })
  );
}

afterEach(() => {
  cleanup();
});

// =====================================================
// 3. Customer Assistant Test Suite
// =====================================================

describe("Nattoguard Customer Assistant", () => {

  // -------------------------------------------------
  // TEST 1: Interface
  // -------------------------------------------------

  it("renders the assistant interface", () => {
    renderAssistant();

    expect(
      screen.getByRole("heading", {
        name: "Customer Assistant Preview",
      })
    ).toBeTruthy();

    expect(
      screen.getByText("Rule-based · No LLM")
    ).toBeTruthy();

    expect(
      screen.getByRole("button", {
        name: "Send",
      })
    ).toBeTruthy();
  });

  // -------------------------------------------------
  // TEST 2: Purchase Probability Explanation
  // -------------------------------------------------

  it("explains the purchase probability", () => {
    renderAssistant();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Explain the purchase probability",
      })
    );

    expect(
      screen.getByText(
        /27\.8% probability of purchase/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /experimental screening threshold is 20\.0%/
      )
    ).toBeTruthy();
  });

  // -------------------------------------------------
  // TEST 3: Behavioral Segmentation
  // -------------------------------------------------

  it("explains behavioral segmentation", () => {
    renderAssistant();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Why this engagement segment?",
      })
    );

    expect(
      screen.getByText(
        /K-Means assigned this session to/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /Moderate Engagement Browsers/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /Feature-level explanations for the cluster assignment have not been implemented/
      )
    ).toBeTruthy();
  });

  // -------------------------------------------------
  // TEST 4: Suggested Action
  // -------------------------------------------------

  it("explains the decision recommendation", () => {
    renderAssistant();

    fireEvent.click(
      screen.getByRole("button", {
        name: "What action is suggested?",
      })
    );

    expect(
      screen.getByText(
        /Current decision: P2 - Engagement Review/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /Offer product information for human review/
      )
    ).toBeTruthy();
  });

  // -------------------------------------------------
  // TEST 5: Unsupported Product Information
  // -------------------------------------------------

  it("rejects unsupported product information", () => {
    renderAssistant();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Can you provide product details?",
      })
    );

    expect(
      screen.getByText(
        /No verified product catalog/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /approved knowledge source would be required/
      )
    ).toBeTruthy();
  });

  // -------------------------------------------------
  // TEST 6: Typed Question and Human Review
  // -------------------------------------------------

  it("handles typed questions about human review", () => {
    renderAssistant();

    const input = screen.getByRole("textbox", {
      name: "Ask about this analysis",
    });

    fireEvent.change(input, {
      target: {
        value: "Is human review required?",
      },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Send",
      })
    );

    expect(
      screen.getByText(
        /The decision engine marks recommendations for human review/
      )
    ).toBeTruthy();

    expect(
      (input as HTMLInputElement).value
    ).toBe("");
  });

});
