import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Container } from "../container";
import classes from "../container.styles.module.css";

it("renders the shared frame with its scoped layout class", () => {
  render(
    <Container data-testid="frame" aria-label="Screen frame">
      content
    </Container>,
  );

  const frame = screen.getByTestId("frame");
  expect(frame.tagName).toBe("DIV");
  expect(frame).toHaveAccessibleName("Screen frame");
  expect(frame).toHaveClass(classes.frame);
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
  expect(frame).toHaveClass(classes.frame);
  expect(frame).toHaveClass("extra");
  expect(frame.style.minHeight).toBe("100vh");
});
