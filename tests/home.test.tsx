import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("Home landing page", () => {
  it("renders SmogShield AI title, tagline, and subtitle", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "SmogShield AI" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your Intelligent Urban Air Quality Assistant")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Understand your air. Protect your family. Make smarter everyday decisions."
      )
    ).toBeInTheDocument();
  });
});
