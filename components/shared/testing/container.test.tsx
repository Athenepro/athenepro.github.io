import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Container } from "../container";

it("renders the shared frame with provider-free layout styles", () => {
  render(
    <Container data-testid="frame" aria-label="Screen frame">
      content
    </Container>,
  );

  const frame = screen.getByTestId("frame");
  expect(frame.tagName).toBe("DIV");
  expect(frame).toHaveAccessibleName("Screen frame");
  expect(frame.style.width).toBe("100%");
  expect(frame.style.maxWidth).toBe("80rem");
  expect(frame.style.marginInline).toBe("auto");
  expect(frame.style.boxSizing).toBe("border-box");
  expect(frame.style.paddingInline).toBe("clamp(1rem, 4vw, 2rem)");
  expect(frame.style.paddingBlock).toBe("1.5rem");
  expect(frame).toHaveTextContent("content");
});

it("lets callers extend the shared frame without losing its defaults", () => {
  render(
    <Container
      data-testid="frame"
      className="extra"
      style={{ minHeight: "100vh" }}
    />,
  );

  const frame = screen.getByTestId("frame");
  expect(frame).toHaveClass("extra");
  expect(frame.style.minHeight).toBe("100vh");
  expect(frame.style.maxWidth).toBe("80rem");
});
