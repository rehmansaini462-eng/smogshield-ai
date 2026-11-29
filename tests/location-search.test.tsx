import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LocationSearch } from "@/components/dashboard/LocationSearch";
import type { GeocodingLocation } from "@/types/air-quality";

const INITIAL_LOCATION: GeocodingLocation = {
  id: 1270647,
  name: "Gurdaspur",
  admin1: "Punjab",
  country: "India",
  countryCode: "IN",
  latitude: 32.03933,
  longitude: 75.40318,
};

describe("LocationSearch race-condition & abort handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("aborts the first request when a second search starts and ignores delayed stale results", async () => {
    let resolveFirst: ((value: Response) => void) | undefined;
    let firstSignal: AbortSignal | undefined;

    const firstPromise = new Promise<Response>((resolve) => {
      resolveFirst = resolve;
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementationOnce((_url, init) => {
        firstSignal = init?.signal as AbortSignal | undefined;
        return firstPromise;
      })
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 1273294,
                name: "Delhi",
                latitude: 28.65,
                longitude: 77.23,
                country: "India",
                countryCode: "IN",
                admin1: "Delhi",
              },
            ],
          }),
          { status: 200 }
        )
      );

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    const form = input.closest("form")!;

    fireEvent.change(input, { target: { value: "Lahore" } });
    fireEvent.submit(form);

    expect(firstSignal?.aborted).toBe(false);
    expect(form).toHaveAttribute("aria-busy", "true");

    fireEvent.change(input, { target: { value: "Delhi" } });
    fireEvent.submit(form);

    expect(firstSignal?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await waitFor(() => {
      expect(screen.getByText("Delhi")).toBeInTheDocument();
    });

    // Simulate a delayed resolution from the superseded first request
    resolveFirst?.(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 1172451,
              name: "Lahore",
              latitude: 31.55,
              longitude: 74.34,
              country: "Pakistan",
              countryCode: "PK",
              admin1: "Punjab",
            },
          ],
        }),
        { status: 200 }
      )
    );

    await waitFor(() => {
      expect(screen.getByText("Delhi")).toBeInTheDocument();
    });
    expect(screen.queryByText("Lahore")).not.toBeInTheDocument();
  });

  it("handles AbortError silently without displaying an error", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new DOMException("Aborted", "AbortError")
    );

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Searching/i })
      ).not.toBeInTheDocument();
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("performs normal city search and selection cleanly", async () => {
    const onSelect = vi.fn();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 2643743,
              name: "London",
              latitude: 51.51,
              longitude: -0.13,
              country: "United Kingdom",
              countryCode: "GB",
              admin1: "England",
            },
          ],
        }),
        { status: 200 }
      )
    );

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={onSelect}
      />
    );

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: "London", country: "United Kingdom" })
    );
  });

  it("rejects empty, whitespace-only, and 1-character queries without calling fetch or sticking in loading", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    const form = input.closest("form")!;

    for (const invalidQuery of ["", "   ", "a"]) {
      fireEvent.change(input, { target: { value: invalidQuery } });
      fireEvent.submit(form);

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter at least 2 characters to search for a city."
      );
      expect(
        screen.queryByRole("button", { name: /Searching/i })
      ).not.toBeInTheDocument();
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("displays empty-results message when no cities match and recovers on a later valid search", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [] }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 1273294,
                name: "Delhi",
                latitude: 28.65,
                longitude: 77.23,
                country: "India",
                countryCode: "IN",
                admin1: "Delhi",
              },
            ],
          }),
          { status: 200 }
        )
      );

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    const form = input.closest("form")!;

    fireEvent.change(input, { target: { value: "Atlantis" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(
        screen.getByText(/No matching cities found for/i)
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("list", { name: "City search results" })
    ).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Delhi" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText("Delhi")).toBeInTheDocument();
    });
    expect(
      screen.queryByText(/No matching cities found/i)
    ).not.toBeInTheDocument();
  });

  it("displays accessible errors on network failure and non-OK HTTP responses, then recovers on valid search", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new TypeError("Network failure"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: "The geocoding service returned an unexpected response." },
          }),
          { status: 502 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 1172451,
                name: "Lahore",
                latitude: 31.55,
                longitude: 74.34,
                country: "Pakistan",
                countryCode: "PK",
                admin1: "Punjab",
              },
            ],
          }),
          { status: 200 }
        )
      );

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    const form = input.closest("form")!;

    fireEvent.change(input, { target: { value: "Lahore" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Network error while searching for cities."
      );
    });

    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The geocoding service returned an unexpected response."
      );
    });

    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText("Lahore")).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears input, results, errors, and cancels pending requests without allowing stale repopulation", async () => {
    let resolvePending: ((value: Response) => void) | undefined;
    let pendingSignal: AbortSignal | undefined;

    const pendingPromise = new Promise<Response>((resolve) => {
      resolvePending = resolve;
    });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockImplementationOnce((_url, init) => {
        pendingSignal = init?.signal as AbortSignal | undefined;
        return pendingPromise;
      });

    render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    const form = input.closest("form")!;

    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: "Paris" } });
    fireEvent.submit(form);

    expect(pendingSignal?.aborted).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Clear search query" }));

    expect(pendingSignal?.aborted).toBe(true);
    expect(input).toHaveValue("");
    expect(screen.queryByText("London")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    resolvePending?.(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 2988507,
              name: "Paris",
              latitude: 48.85,
              longitude: 2.35,
              country: "France",
              countryCode: "FR",
            },
          ],
        }),
        { status: 200 }
      )
    );

    await waitFor(() => {
      expect(screen.queryByText("Paris")).not.toBeInTheDocument();
    });
  });

  it("aborts pending geocoding request when LocationSearch unmounts", () => {
    let capturedSignal: AbortSignal | undefined;
    const pendingPromise = new Promise<Response>(() => {});

    vi.spyOn(globalThis, "fetch").mockImplementationOnce((_url, init) => {
      capturedSignal = init?.signal as AbortSignal | undefined;
      return pendingPromise;
    });

    const { unmount } = render(
      <LocationSearch
        selectedLocation={INITIAL_LOCATION}
        isDefaultLocation={true}
        onSelectLocation={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "Tokyo" } });
    fireEvent.submit(input.closest("form")!);

    expect(capturedSignal?.aborted).toBe(false);
    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
