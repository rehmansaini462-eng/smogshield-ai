"use client";

import { memo, useEffect, useRef, useState, type FormEvent } from "react";
import { Search, MapPin, Loader2, X } from "lucide-react";
import { isAbortError } from "@/lib/air-quality/errors";
import { safeParseJsonResponse } from "@/lib/air-quality/client-parse";
import type { GeocodingLocation } from "@/types/air-quality";

interface LocationSearchProps {
  selectedLocation: GeocodingLocation;
  isDefaultLocation: boolean;
  onSelectLocation: (location: GeocodingLocation) => void;
}


export const LocationSearch = memo(function LocationSearch({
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
      const payload = await safeParseJsonResponse<{
        results?: GeocodingLocation[];
        error?: { message?: string };
      }>(response);

      if (
        controller.signal.aborted ||
        requestId !== activeRequestIdRef.current
      ) {
        return;
      }

      if (!response.ok) {
        setSearchError(
          payload?.error?.message ?? "Unable to search cities right now."
        );
        setResults([]);
        return;
      }

      setResults(payload?.results ?? []);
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
      className="relative rounded-2xl border border-white/[0.08] bg-[#0b1120]/75 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)]"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">
            {selectedLocation.name}
            {selectedLocation.admin1 ? `, ${selectedLocation.admin1}` : ""}
            {selectedLocation.country ? `, ${selectedLocation.country}` : ""}
          </span>
          {isDefaultLocation ? (
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
              Default location
            </span>
          ) : null}
        </div>

        <form
          onSubmit={handleSearch}
          aria-busy={isSearching}
          className="flex w-full flex-col gap-2.5 sm:flex-row lg:max-w-md"
        >
          <div className="relative flex-1">
            <label htmlFor="city-search-input" className="sr-only">
              Search city name
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="city-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g. Lahore, Delhi, London)..."
              autoComplete="off"
              className="w-full rounded-xl border border-white/[0.08] bg-slate-950/80 py-2.5 pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition-all duration-200 focus:border-cyan-500/50 focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
            {query ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 px-4 py-2.5 text-sm font-medium text-white shadow-[0_0_15px_rgba(6,182,212,0.22)] transition-all duration-200 hover:from-cyan-500 hover:to-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.32)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913]"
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
        <p role="alert" className="mt-3 text-sm font-medium text-rose-400">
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
          className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b1120]/95 backdrop-blur-xl shadow-2xl"
        >
          {results.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                onClick={() => handleSelect(city)}
                className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-cyan-500/10 focus-visible:bg-cyan-500/10 focus-visible:outline-none"
              >
                <div>
                  <span className="font-semibold text-slate-100 transition-colors group-hover:text-cyan-200">
                    {city.name}
                  </span>
                  <span className="text-slate-400">
                    {city.admin1 ? `, ${city.admin1}` : ""}
                    {city.country ? ` · ${city.country}` : ""}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-xs text-slate-400 transition-colors group-hover:text-cyan-300">
                  {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
});
