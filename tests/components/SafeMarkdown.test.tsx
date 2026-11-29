import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SafeMarkdown } from "@/components/assistant/SafeMarkdown";

describe("SafeMarkdown Component", () => {
  it("renders empty string without crashing", () => {
    const { container } = render(<SafeMarkdown content="" />);
    expect(container.textContent).toBe("");
  });

  it("renders whitespace-only content without crashing", () => {
    const { container } = render(<SafeMarkdown content="   \n\n\t   " />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it("renders plain paragraph text", () => {
    render(<SafeMarkdown content="Air quality is currently moderate." />);
    expect(screen.getByText("Air quality is currently moderate.")).toBeInTheDocument();
  });

  it("renders inline bold, italic, and inline code formatting", () => {
    render(
      <SafeMarkdown content="Use **N95 mask** when *exercising* outdoors with `PM2.5` elevated." />
    );

    const strongEl = screen.getByText("N95 mask");
    expect(strongEl.tagName).toBe("STRONG");

    const emEl = screen.getByText("exercising");
    expect(emEl.tagName).toBe("EM");

    const codeEl = screen.getByText("PM2.5");
    expect(codeEl.tagName).toBe("CODE");
  });

  it("renders level 1, 2, and 3 headings as h3 elements with appropriate styles", () => {
    render(
      <SafeMarkdown
        content={`# Primary Heading
## Secondary Heading
### Tertiary Heading`}
      />
    );

    const h1Heading = screen.getByText("Primary Heading");
    expect(h1Heading.tagName).toBe("H3");
    expect(h1Heading.className).toContain("text-base");

    const h2Heading = screen.getByText("Secondary Heading");
    expect(h2Heading.tagName).toBe("H3");
    expect(h2Heading.className).toContain("text-sm");

    const h3Heading = screen.getByText("Tertiary Heading");
    expect(h3Heading.tagName).toBe("H3");
    expect(h3Heading.className).toContain("text-sm");
  });

  it("renders unordered lists (- and *)", () => {
    render(
      <SafeMarkdown
        content={`- Close windows during peak smog
* Run HEPA air purifier
- Wear protective mask`}
      />
    );

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(3);
    expect(listItems[0]?.textContent).toBe("Close windows during peak smog");
    expect(listItems[1]?.textContent).toBe("Run HEPA air purifier");
    expect(listItems[2]?.textContent).toBe("Wear protective mask");
  });

  it("renders ordered lists (1. 2. 3.)", () => {
    render(
      <SafeMarkdown
        content={`1. Check AQI forecast
2. Reschedule strenuous outdoor running
3. Ventilate indoors when AQI improves`}
      />
    );

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(3);
    expect(listItems[0]?.textContent).toBe("Check AQI forecast");
    expect(listItems[1]?.textContent).toBe("Reschedule strenuous outdoor running");
    expect(listItems[2]?.textContent).toBe("Ventilate indoors when AQI improves");
  });

  it("normalizes escaped markdown characters (un-escaping backslashes)", () => {
    const { container } = render(<SafeMarkdown content="Normalizing \[brackets\] and \#hash." />);
    expect(container.textContent).toBe("Normalizing [brackets] and #hash.");
  });

  it("handles unclosed formatting tokens gracefully without crashing", () => {
    const { container } = render(
      <SafeMarkdown content="Here is a single unmatched *asterisk and unmatched `backtick." />
    );
    expect(container.textContent).toContain("unmatched *asterisk");
    expect(container.textContent).toContain("unmatched `backtick.");
  });

  it("renders literal XSS payloads as plain text without executing or injecting HTML", () => {
    const maliciousPayload = `<script>alert('xss')</script><img src="x" onerror="alert(1)" /><iframe src="evil.com"></iframe>`;
    const { container } = render(<SafeMarkdown content={maliciousPayload} />);

    // Must not create script, img, or iframe DOM elements
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("iframe")).toBeNull();

    // The text must be rendered as literal escaped text
    expect(container.textContent).toContain("<script>alert('xss')</script>");
    expect(container.textContent).toContain('<img src="x" onerror="alert(1)" />');
  });

  it("renders mixed paragraphs and lists correctly", () => {
    const content = `Protecting against air pollution requires multiple layers.

- Wear an N95 respirator
- Monitor hourly AQI

Stay safe!`;

    render(<SafeMarkdown content={content} />);
    expect(screen.getByText("Protecting against air pollution requires multiple layers.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Stay safe!")).toBeInTheDocument();
  });
});
