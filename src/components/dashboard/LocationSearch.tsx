"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Search, MapPin, Loader2, X } from "lucide-react";
import type { GeocodingLocation } from "@/types/air-quality";

interface LocationSearchProps {
  selectedLocation: GeocodingLocation;
  isDefaultLocation: boolean;
  onSelectLocation: (location: GeocodingLocation) => void;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

export function LocationSearch({
  selectedLocation,
  isDefaultLocation,
  onSelectLocation,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodingLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    if (trimmed.length < 2) {
      activeRequestIdRef.current += 1;
      setIsSearching(false);
      setSearchError("Enter at least 2 characters to search for a city.");
      setResults([]);
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++activeRequestIdRef.current;

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(false);

    try {
      const response = await fetch(
        `/api/geocoding?name=${encodeURIComponent(trimmed)}`,
        { signal: controller.signal }
      );
      const payload = (await response.json()) as {
        results?: GeocodingLocation[];
        error?: { message?: string };
      };

      if (
        controller.signal.aborted ||
        requestId !== activeRequestIdRef.current
      ) {
        return;
      }

      if (!response.ok) {
        setSearchError(
          payload.error?.message ?? "Unable to search cities right now."
        );
        setResults([]);
        return;
      }

      setResults(payload.results ?? []);
      setHasSearched(true);
    } catch (error) {
      if (
        isAbortError(error) ||
        controller.signal.aborted ||
        requestId !== activeRequestIdRef.current
      ) {
        return;
      }
      setSearchError("Network error while searching for cities.");
      setResults([]);
    } finally {
      if (
        !controller.signal.aborted &&
        requestId === activeRequestIdRef.current
      ) {
        setIsSearching(false);
      }
    }
  }

  function handleSelect(location: GeocodingLocation) {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeRequestIdRef.current += 1;
    setIsSearching(false);
    onSelectLocation(location);
    setResults([]);
    setHasSearched(false);
    setSearchError(null);
  }

  function handleClear() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeRequestIdRef.current += 1;
    setIsSearching(false);
    setQuery("");
    setResults([]);
    setHasSearched(false);
    setSearchError(null);
  }

  return (
    <section
      aria-label="City location search"
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <MapPin
            className="h-4 w-4 shrink-0 text-teal-400"
            aria-hidden="true"
          />
          <span className="text-sm font-medium text-slate-200">
            {selectedLocation.name}
            {selectedLocation.admin1 ? `, ${selectedLocation.admin1}` : ""}
            {selectedLocation.country ? `, ${selectedLocation.country}` : ""}
          </span>
          {isDefaultLocation ? (
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
              Default location
            </span>
          ) : null}
        </div>

        <form
          onSubmit={handleSearch}
          className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md"
        >
          <div className="relative flex-1">
            <label htmlFor="city-search-input" className="sr-only">
              Search city name
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="city-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g. Lahore, Delhi, London)..."
              autoComplete="off"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
            {query ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-teal-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            {isSearching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Searching</span>
              </>
            ) : (
              <span>Search</span>
            )}
          </button>
        </form>
      </div>

      {searchError ? (
        <p role="alert" className="mt-3 text-sm text-rose-400">
          {searchError}
        </p>
      ) : null}

      {hasSearched && results.length === 0 && !searchError ? (
        <p className="mt-3 text-sm text-slate-400">
          No matching cities found for &ldquo;{query.trim()}&rdquo;. Try another
          city name.
        </p>
      ) : null}

      {results.length > 0 ? (
        <ul
          aria-label="City search results"
          className="mt-3 divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80"
        >
          {results.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                onClick={() => handleSelect(city)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-800/70 focus-visible:bg-slate-800 focus-visible:outline-none"
              >
                <div>
                  <span className="font-medium text-slate-100">
                    {city.name}
                  </span>
                  <span className="text-slate-400">
                    {city.admin1 ? `, ${city.admin1}` : ""}
                    {city.country ? ` · ${city.country}` : ""}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-xs text-slate-500">
                  {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
