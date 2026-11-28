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
});
