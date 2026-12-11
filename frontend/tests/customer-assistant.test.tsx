
/**
 * @vitest-environment jsdom
 *
 * Nattoguard AI Revenue System V2
 * Customer Assistant Reliability Tests
 *
 * Tests illustrative analysis results.
 * No Docker or FastAPI server required.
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

function renderAssistant(
  analysis: AssistantAnalysis = mockAnalysis
) {
  return render(
    createElement(CustomerAssistant, {
      analysis,
    })
  );
}

function askTypedQuestion(question: string) {
  const input = screen.getByRole("textbox", {
    name: "Ask about this analysis",
  });

  fireEvent.change(input, {
    target: {
      value: question,
    },
  });

  fireEvent.click(
    screen.getByRole("button", {
      name: "Send",
    })
  );

  return input as HTMLInputElement;
}

afterEach(() => {
  cleanup();
});

// =====================================================
// 3. Core Customer Assistant Tests
// =====================================================

describe("Nattoguard Customer Assistant", () => {

  // TEST 1 — Interface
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

  // TEST 2 — Purchase probability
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

  // TEST 3 — Behavioral segmentation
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
        /Feature-level explanations for the cluster assignment have not been implemented/
      )
    ).toBeTruthy();
  });

  // TEST 4 — Decision recommendation
  it("explains the suggested action", () => {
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

  // TEST 5 — Unsupported product information
  it("rejects unsupported product details", () => {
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

  // TEST 6 — Typed question
  it("handles typed human-review questions", () => {
    renderAssistant();

    const input = askTypedQuestion(
      "Is human review required?"
    );

    expect(
      screen.getByText(
        /The decision engine marks recommendations for human review/
      )
    ).toBeTruthy();

    expect(input.value).toBe("");
  });

  // ===================================================
  // 4. Additional Reliability Tests
  // ===================================================

  // TEST 7 — Empty questions
  it("disables submission for empty questions", () => {
    renderAssistant();

    const send = screen.getByRole("button", {
      name: "Send",
    }) as HTMLButtonElement;

    expect(send.disabled).toBe(true);

    const input = screen.getByRole("textbox", {
      name: "Ask about this analysis",
    });

    fireEvent.change(input, {
      target: {
        value: "   ",
      },
    });

    expect(send.disabled).toBe(true);

    const conversation = screen.getByLabelText(
      "Assistant conversation"
    );

    expect(conversation.children.length).toBe(1);
  });

  // TEST 8 — Question length
  it("limits questions to 300 characters", () => {
    renderAssistant();

    const input = screen.getByRole("textbox", {
      name: "Ask about this analysis",
    }) as HTMLInputElement;

    expect(input.maxLength).toBe(300);

    const longQuestion =
      "probability " + "x".repeat(400);

    askTypedQuestion(longQuestion);

    const conversation = screen.getByLabelText(
      "Assistant conversation"
    );

    expect(conversation.children.length).toBe(3);

    const userMessage =
      conversation.children[1].textContent ?? "";

    expect(userMessage.length).toBeLessThanOrEqual(300);
  });

  // TEST 9 — Message history
  it("retains at most 20 conversation messages", () => {
    renderAssistant();

    const prompt = screen.getByRole("button", {
      name: "Explain the purchase probability",
    });

    for (let index = 0; index < 12; index++) {
      fireEvent.click(prompt);
    }

    const conversation = screen.getByLabelText(
      "Assistant conversation"
    );

    expect(conversation.children.length).toBe(20);

    expect(
      conversation.textContent
    ).toContain("27.8% probability of purchase");
  });

  // TEST 10 — Updated analysis
  it("uses updated analysis data for new replies", () => {
    const view = renderAssistant();

    const updatedAnalysis: AssistantAnalysis = {
      ...mockAnalysis,

      purchase_prediction: {
        ...mockAnalysis.purchase_prediction,
        purchase_probability: 0.64,
      },
    };

    view.rerender(
      createElement(CustomerAssistant, {
        analysis: updatedAnalysis,
      })
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Explain the purchase probability",
      })
    );

    expect(
      screen.getByText(
        /64\.0% probability of purchase/
      )
    ).toBeTruthy();
  });

  // TEST 11 — Workflow explanation
  it("explains the suggested workflow safely", () => {
    renderAssistant();

    askTypedQuestion(
      "What workflow is suggested?"
    );

    expect(
      screen.getByText(
        /Product information is the suggested workflow/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /verified product catalog would be needed/
      )
    ).toBeTruthy();
  });

  // TEST 12 — Unsupported general questions
  it("provides a bounded fallback response", () => {
    renderAssistant();

    askTypedQuestion(
      "Tell me a joke"
    );

    expect(
      screen.getByText(
        /I can explain the purchase probability, the engagement segment/
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        /separate approved data source is needed/
      )
    ).toBeTruthy();
  });
});
