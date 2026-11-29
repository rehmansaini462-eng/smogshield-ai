# SmogShield AI

> Intelligent urban air quality awareness, predictive outdoor activity planning, and grounded environmental health guidance powered by Open-Meteo atmospheric models and Google Gemini.

---

## Table of Contents

- [Overview](#overview)
- [The Problem & Target Audience](#the-problem--target-audience)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Data Sources & Limitations](#data-sources--limitations)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Variables](#environment-variables)
- [API Route Reference](#api-route-reference)
- [Grounded Gemini AI Assistant](#grounded-gemini-ai-assistant)
- [24-Hour Forecast & Smart Activity Planner](#24-hour-forecast--smart-activity-planner)
- [Security & Abuse Protection](#security--abuse-protection)
- [Quality Assurance & Testing](#quality-assurance--testing)
- [Limitations & Medical Disclaimer](#limitations--medical-disclaimer)
- [Screenshots & Demo](#screenshots--demo)
- [Repository Status](#repository-status)

---

## Overview

**SmogShield AI** is an environmental decision-support web application engineered to assist families, commuters, and sensitive populations in mitigating exposure to severe air pollution and seasonal smog episodes. By integrating hourly atmospheric dispersion models from Open-Meteo with Google Gemini's reasoning capabilities, SmogShield AI transforms model-based air quality estimates into actionable, evidence-conscious daily recommendations.

The application computes current model-based United States Air Quality Index (US AQI) estimates, tracks six primary air pollutants alongside ground-level UV index as an environmental indicator, evaluates 24-hour forward-looking forecast windows for outdoor exercise or commuting, and provides a contextual AI health guide grounded in current atmospheric model estimates.

---

## The Problem & Target Audience

### The Challenge
Seasonal smog and chronic particulate pollution represent major global health hazards, particularly across urban centers in South Asia and rapidly industrializing regions. During winter temperature inversions, fine inhalable particles ($\text{PM}_{2.5}$ and $\text{PM}_{10}$) and toxic gases ($\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, and $\text{O}_3$) become trapped near ground level, frequently driving the US AQI into **Unhealthy** ($>150$), **Very Unhealthy** ($>200$), and **Hazardous** ($>300$) tiers.

Standard weather apps often report air quality as an afterthought, lacking:
1. Hourly forward-looking projections to identify cleaner breathing windows.
2. Sensitivity-adjusted planning thresholds tailored to children, the elderly, or asthmatics.
3. Conversational AI health guidance that refuses to invent data or dispense unsubstantiated medical claims.

### Intended Users
- **Families & Sensitive Groups**: Parents planning school runs, elderly individuals, and people with asthma or chronic obstructive pulmonary disease (COPD).
- **Outdoor Enthusiasts & Commuters**: Runners, cyclists, and daily commuters timing lower-exposure transit windows.
- **Urban Residents**: Anyone seeking accessible local air quality estimates with practical exposure reduction steps.

---

## Key Features

- **Live Air Quality Dashboard**: Current model-based US AQI estimates with color-coded severity badges, dominant pollutant callouts, and local observation timestamps.
- **Detailed Pollutant Grid**: Individual readings for six primary air pollutants ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{CO}$, $\text{NO}_2$, $\text{SO}_2$, and $\text{O}_3$), plus ground-level UV Index reported separately as an environmental indicator.
- **Global City Search**: Dynamic geocoding with debounced auto-complete, regional administrative tags, and seamless location switching.
- **24-Hour Predictive AQI Chart**: Interactive hourly trend visualization displaying expected atmospheric shifts across the upcoming day.
- **Smart Outdoor Activity Planner**: Algorithmic rolling-window evaluator that identifies optimal, lower-exposure windows for 1-, 2-, or 3-hour outdoor sessions based on user profile and exertion intensity.
- **Grounded Gemini Health Assistant**: Conversational AI assistant strictly grounded in the active session's air quality context, equipped with automatic model fallback (`gemini-3.8-flash` to `gemini-3.5-flash-lite`), prompt isolation, and anti-hallucination guardrails.
- **Refresh Protection**: 30-second post-refresh cooldown timers and in-flight request deduplication on both Dashboard and Tools pages to safeguard upstream APIs.

---

## Technology Stack

| Layer | Technology | Exact Version | Purpose |
|---|---|---|---|
| **Framework** | [Next.js](https://nextjs.org/) (App Router) | `16.4.6` | Server components, routing, API handlers, static generation |
| **Runtime & UI** | [React](https://react.dev/) | `19.3.0` | UI component tree, client hooks, concurrent rendering |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `^5` (resolved `5.9.3`) | Strict type checking, shared domain interfaces |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `4.3.3` | Modern utility-first styling with `@tailwindcss/turbopack` (`4.3.3`) |
| **AI SDK** | [@google/genai](https://www.npmjs.com/package/@google/genai) | `^3.6.1` (resolved `3.6.1`) | Official Google Gen AI SDK for Gemini models |
| **Validation** | [Zod](https://zod.dev/) | `^4.6.7` (resolved `4.6.7`) | Runtime request body, query parameter, and API schema parsing |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.83.0` (resolved `1.83.0`) | Lightweight SVG icons |
| **Unit Testing** | [Vitest](https://vitest.dev/) | `^5.1.2` (resolved `5.1.2`) | Fast ESM unit and integration testing engine |
| **DOM Testing** | [React Testing Library](https://testing-library.com/) | `^16.3.3` (resolved `16.3.3`) | User-centric UI component testing |
| **DOM Environment** | [jsdom](https://github.com/jsdom/jsdom) | `^31.0.1` (resolved `31.0.1`) | Headless browser DOM emulation for test runners |

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Browser (React 19 / Next.js)"]
        UI_Dash["Dashboard (AirQualityDashboard)"]
        UI_Tools["24-Hour Forecast & Planner (/tools)"]
        UI_Assistant["AI Assistant (/assistant)"]
        Ctx["AirQualityContext (Selected Location, Cooldown)"]
        UI_Dash --> Ctx
        UI_Tools --> Ctx
        UI_Assistant --> Ctx
    end

    subgraph Server ["Next.js App Router Backend"]
        Route_AQ["GET /api/air-quality"]
        Route_Forecast["GET /api/air-quality/forecast"]
        Route_Geo["GET /api/geocoding"]
        Route_AI["POST /api/assistant\n(32 KiB Limit & Strict UTF-8 Parsing)"]

        Service_OM["Open-Meteo Service\n(Timeout & Next.js Revalidation Cache)"]
        Service_AI["Gemini Service\n(Prompt Grounding, Retry & Fallback)"]

        Route_AQ --> Service_OM
        Route_Forecast --> Service_OM
        Route_Geo --> Service_OM
        Route_AI --> Service_AI
    end

    subgraph External ["External Services"]
        OM_AQ["Open-Meteo Air Quality API\n(Atmospheric Dispersion Models)"]
        OM_Geo["Open-Meteo Geocoding API"]
        Google_AI["Google Gemini API\n(gemini-3.8-flash / gemini-3.5-flash-lite)"]

        Service_OM -->|HTTPS GET| OM_AQ
        Service_OM -->|HTTPS GET| OM_Geo
        Service_AI -->|HTTPS POST| Google_AI
    end

    Ctx -->|fetch| Route_AQ
    UI_Tools -->|fetch| Route_Forecast
    UI_Dash -->|fetch| Route_Geo
    UI_Assistant -->|fetch| Route_AI
```

### Architectural Highlights
1. **Unidirectional Location Synchronization**: The user's active geographic location is held in `AirQualityContext`. When a new city is selected, both Dashboard and Tools view automatically synchronize to the new coordinates.
2. **Layered Cache Defense**: Read-heavy endpoints issue edge cache headers (`s-maxage`, `stale-while-revalidate`) while Next.js fetch caching absorbs redundant upstream calls.
3. **Bounded Ingestion**: The AI assistant route enforces a hard 32 KiB stream read limit before JSON parsing, eliminating memory bloat attacks.

---

## Data Sources & Limitations

### Upstream Provider
All meteorological and air quality data is supplied by [Open-Meteo](https://open-meteo.com/):
- **Air Quality API**: Provides current and 24-hour forecasted pollutant concentrations using combined atmospheric dispersion and weather forecast models (including Copernicus CAMS, ECMWF, and NOAA GFS).
- **Geocoding API**: Resolves city names to geographic coordinates, administrative regions, country codes, and local timezones.

### Model-Based Estimations vs. Physical Sensors
- **Model Estimates**: Open-Meteo calculations represent geographic grid cell estimates generated by numerical prediction models, satellite observations, and emission inventories.
- **Not Direct Sensor Readings**: Data does **not** originate from hyper-local physical ground stations or roadside monitors. Micro-climates, localized burning, or immediate traffic congestion may cause discrepancies with street-level conditions.
- **Update Cadence**: Meteorological models are updated periodically according to upstream provider run cycles. Rapid manual refreshes may return the same model outputs until upstream data is updated.

---

## Installation & Local Setup

### Prerequisites
- **Node.js**: Minimum `v20.9.0` required by Next.js 16 (`v20.x` or `v22.x` LTS recommended).
- **npm**: `v10.x` or higher recommended.
- **Google Gemini API Key**: Obtain a key from [Google AI Studio](https://aistudio.google.com/).

### Step-by-Step Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/rehmansaini462-eng/smogshield-ai.git
   cd smogshield-ai
   ```

2. **Install project dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Copy the example environment template:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and insert your Gemini API key:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Open the application**:
   Navigate to [http://localhost:3000](http://localhost:3000) in your web browser.

---

## Environment Variables

Every variable supported by the application is documented below. Values must be placed in `.env.local` for local development.

| Variable Name | Required? | Exposure | Default Value | Description |
|---|---|---|---|---|
| `GEMINI_API_KEY` | **Yes** (for AI) | **Server-Only** | *None* | Google Gemini API key used by `@google/genai` to generate assistant replies. Never exposed to the browser. |
| `GEMINI_MODEL` | No | **Server-Only** | `gemini-3.8-flash` | The primary Gemini model used for conversational air-quality guidance. |
| `GEMINI_FALLBACK_MODEL` | No | **Server-Only** | `gemini-3.5-flash-lite` | The secondary fallback model invoked automatically if the primary model encounters HTTP 503 high-demand errors. |
| `NEXT_PUBLIC_OPEN_METEO_AIR_QUALITY_URL` | No | Public (Client/Server) | `https://air-quality-api.open-meteo.com/v1/air-quality` | Custom or proxy endpoint URL for Open-Meteo Air Quality requests. |
| `NEXT_PUBLIC_OPEN_METEO_GEOCODING_URL` | No | Public (Client/Server) | `https://geocoding-api.open-meteo.com/v1/search` | Custom or proxy endpoint URL for Open-Meteo Geocoding searches. |

---

## API Route Reference

### 1. `GET /api/air-quality`
Retrieves current atmospheric model estimates and classified US AQI for specific coordinates.

- **Query Parameters**:
  - `latitude` (required): Decimal latitude between `-90` and `90`.
  - `longitude` (required): Decimal longitude between `-180` and `180`.
  - `fresh` (optional): Set to `1` or `true` to bypass cache.
- **Validation**: Enforced via Zod `coordinatesQuerySchema`.
- **Caching**:
  - Downstream / CDN: `Cache-Control: public, s-maxage=120, stale-while-revalidate=300` (`no-store` when `fresh=1`).
  - Server-Side Upstream Fetch: Next.js fetch cache with `{ next: { revalidate: 120 } }` (`{ cache: "no-store" }` when `fresh=1`).
- **Responses**:
  - `200 OK`: `{ data: AirQualityData }`
  - `400 Bad Request`: `{ error: { code: "INVALID_COORDINATES", message: string } }`
  - `502 Bad Gateway`: Upstream network failure, malformed JSON, or unavailable data.
  - `504 Gateway Timeout`: Upstream timed out (8,000 ms limit).

---

### 2. `GET /api/air-quality/forecast`
Retrieves 24-hour forward-looking hourly air quality predictions.

- **Query Parameters**:
  - `latitude` (required): Decimal latitude between `-90` and `90`.
  - `longitude` (required): Decimal longitude between `-180` and `180`.
  - `fresh` (optional): Set to `1` or `true` to bypass cache.
- **Validation**: Enforced via Zod `coordinatesQuerySchema`.
- **Caching**:
  - Downstream / CDN: `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` (`no-store` when `fresh=1`).
  - Server-Side Upstream Fetch: Next.js fetch cache with `{ next: { revalidate: 300 } }` (`{ cache: "no-store" }` when `fresh=1`).
- **Responses**:
  - `200 OK`: `{ data: ForecastData }` (Contains 24 `HourlyForecastPoint` items).
  - `400 Bad Request`: `{ error: { code: "INVALID_COORDINATES", message: string } }`
  - `502 Bad Gateway`: Upstream forecast formatting or unreachable error.
  - `504 Gateway Timeout`: Upstream timed out (8,000 ms limit).

---

### 3. `GET /api/geocoding`
Searches for cities and geographic regions by name.

- **Query Parameters**:
  - `name` (required): Search string (trimmed, 1 to 100 characters).
- **Validation**: Enforced via Zod `geocodingQuerySchema`.
- **Caching**:
  - Downstream / CDN: `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`.
  - Server-Side Upstream Fetch: Next.js fetch cache with `{ next: { revalidate: 300 } }`.
- **Responses**:
  - `200 OK`: `{ results: GeocodingLocation[] }` (Matching cities with coordinates and administrative hierarchy).
  - `400 Bad Request`: `{ error: { code: "INVALID_QUERY", message: string } }`
  - `502 Bad Gateway`: Upstream geocoding service unreachable or malformed.
  - `504 Gateway Timeout`: Upstream timed out (8,000 ms limit).

---

### 4. `POST /api/assistant`
Generates conversational health and safety advice using Google Gemini, grounded in current model-based air quality estimates.

- **Caching**: Downstream response emits `Cache-Control: no-store` (no caching; calls Google Gen AI SDK directly).
- **Request Security**:
  - Maximum body size of **32 KiB** enforced before full stream buffering.
  - Bounded stream consumption aborts oversized requests early with `413 Payload Too Large`.
  - UTF-8 decoding with `fatal: true` rejects malformed byte sequences with `400 Bad Request`.
- **Request Body (JSON)**:
  ```json
  {
    "message": "Is it safe to go for a run right now?",
    "history": [
      { "role": "user", "content": "Hello" },
      { "role": "assistant", "content": "Hi! How can I help with air quality today?" }
    ],
    "context": {
      "location": { "name": "Lahore", "admin1": "Punjab", "country": "Pakistan" },
      "airQuality": { ... }
    }
  }
  ```
- **Validation Rules**:
  - `message`: Required string, 1 to 2,000 characters.
  - `history`: Array of max 12 items with valid roles (`user` or `assistant`).
  - `context`: Optional object containing structured location and air quality fields.
- **Responses**:
  - `200 OK`: `{ reply: string, model: string, timestamp: string }`
  - `400 Bad Request`: Malformed JSON or invalid schema format.
  - `413 Payload Too Large`: Request body exceeds 32,768 bytes.
  - `429 Too Many Requests`: Upstream Gemini rate limit triggered.
  - `499 Client Closed Request`: Request aborted by client.
  - `502 Bad Gateway`: Gemini upstream authentication, model unavailable, or empty response error.
  - `503 Service Unavailable`: `GEMINI_API_KEY` missing or upstream high demand on all models.
  - `504 Gateway Timeout`: Gemini inference exceeded 25,000 ms timeout.

---

## Grounded Gemini AI Assistant

The AI Assistant is engineered to provide reliable, grounded air quality advice while mitigating common LLM risks:

### 1. Dynamic System Instruction Grounding
System prompts are built dynamically server-side via `buildAssistantSystemInstruction(context)`. The instruction injects:
- The user's active city, administrative region, and country.
- Grounded pollutant estimates ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{CO}$, $\text{NO}_2$, $\text{SO}_2$, and $\text{O}_3$), UV index indicator, and US AQI status.
- Strict instructions that missing pollutants must be marked `Unavailable` and **never** estimated.
- When no air quality data is available, the model is strictly commanded to disclose that local conditions are unavailable.

### 2. Guardrails & Safety Directives
- **Zero Fabrication**: Explicitly commanded never to fabricate AQI values, trends, or health statistics.
- **Non-Medical Boundary**: Instructed to provide general environmental health recommendations rather than clinical diagnoses or medication advice.
- **Respirator Realism**: Details that N95/KN95 masks filter fine particulates ($\text{PM}_{2.5}$) but do not filter hazardous gases ($\text{CO}$, $\text{O}_3$), and require a tight facial seal.
- **Ventilation Consistency**: Directs users to seal windows and run HEPA filtration when outdoor AQI $\ge 101$, reserving outdoor cross-ventilation strictly for Good AQI conditions (0-50).
- **Prompt Isolation**: Client-supplied `systemInstruction` overrides are rejected on the server. Conversation history is sanitized and passed strictly within structured user and model turns, and server-side safety instructions explicitly instruct the model to disregard user attempts to override safety rules (though no LLM application can claim complete immunity to all adversarial phrasing).

### 3. Dual-Model Fallback Architecture
1. **Primary Attempt**: Submits the prompt to `GEMINI_MODEL` (`gemini-3.8-flash`) with a 25-second timeout (`GEMINI_TIMEOUT_MS = 25000`).
2. **Backoff Retry**: If the primary model returns an HTTP 503 high-demand error, the service waits 400 ms (`PRIMARY_RETRY_BACKOFF_MS = 400`) and retries the primary model once.
3. **Fallback Model**: If the primary retry also fails with 503, the request automatically falls back to `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`).
4. **Other Errors**: Errors such as HTTP 400, 401/403, 404, or 429 throw mapped errors immediately without retrying or falling back.
5. **Sanitized Logs**: API keys and authorization tokens are scrubbed from error logs and client responses.

---

## 24-Hour Forecast & Smart Activity Planner

The Smart Activity Planner at `/tools` assists users in scheduling outdoor exercise, commutes, and errands during the lowest projected pollution windows.

### Profiles & Intensity Matrix
The planner evaluates contiguous time blocks against strict peak US AQI thresholds:

| User Profile | Description | Activity Intensity | Max Allowed Peak US AQI |
|---|---|---|---|
| **General** | Healthy adults and general population | **Light** (Walking, casual commute) | **$\le 100$** |
| **General** | Healthy adults and general population | **Vigorous** (Running, intense sports) | **$\le 75$** |
| **Sensitive** | Children, elderly, respiratory/cardiac conditions | **Light** (Walking, casual commute) | **$\le 50$** |
| **Sensitive** | Children, elderly, respiratory/cardiac conditions | **Vigorous** (Running, cycling) | **$\le 35$** |

*(Note: The implementation defines two intensity levels: Light and Vigorous. Moderate intensity is not implemented).*

### Duration Options
Users can evaluate consecutive windows of **1 hour**, **2 hours**, or **3 hours**.

### Evaluation Algorithm & Tie-Breaking
1. **Sliding Window Slices**: The forecast is sliced into rolling contiguous windows of `durationHours` length across 24 hourly points.
2. **Null & Missing Data Handling**: Windows containing missing, null, or out-of-scale ($< 0$ or $> 500$) AQI values are marked invalid and disqualified from evaluation.
3. **Threshold Filter**: Slices where `peakUsAqi <= thresholdMaxPeakAqi` qualify.
4. **Window Ranking**:
   - Primary: Lowest average US AQI across the window.
   - Tie-breaker 1: Lowest peak US AQI within the window.
   - Tie-breaker 2: Earliest chronological start time.
5. **Suitability Categories**:
   - `"lower-exposure"`: Recommended window where `peakUsAqi <= 50`.
   - `"moderate-caution"`: Recommended window where `peakUsAqi > 50` but meets the threshold.
   - `"no-suitable-window"`: No window within 24 hours meets the conservative peak threshold, prompting advice to move activities indoors.

---

## Security & Abuse Protection

The application implements defense-in-depth measures across network, server, and client layers:

1. **Server-Side API Key Isolation**: `GEMINI_API_KEY` is loaded strictly in server-side functions. It is never prefixed with `NEXT_PUBLIC_`, never bundled into client scripts, and never leaked in error messages.
2. **32 KiB Request Body Limit**: `POST /api/assistant` incrementally inspects raw streamed bytes before JSON parsing. If accumulated bytes exceed 32 KiB, the reader cancels the stream and immediately responds with HTTP 413 `PAYLOAD_TOO_LARGE`.
3. **Application-Wide HTTP Security Headers**: Configured in `next.config.ts` for all routes:
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
4. **Client-Side Refresh & Cooldown Guards**:
   - On button click, the UI sets in-flight state guards (`isRefreshing = true` / `isLoading = true`), disabling the manual refresh button to prevent duplicate concurrent requests.
   - Upon a successful manual refresh, a client-side 30-second cooldown timer begins (`Refresh (30s)`), ignoring repeated clicks until the cooldown elapses.
   - The cooldown resets immediately on location changes and does not start after failed requests, ensuring error retry remains immediate. *(Note: This is a client-side user experience and request guard, not distributed server-side rate limiting)*.

---

## Quality Assurance & Testing

SmogShield AI includes a 136-test automated suite covering data transformations, schemas, mock API endpoints, UI components, and integration flows.

### Running Quality Checks

- **Run all unit & integration tests**:
  ```bash
  npm test
  ```
  *(Runs Vitest across 11 test suites: AQI calculation, validation schemas, activity planner, API route handlers, assistant route, UI components, and full integration tests).*

- **Run TypeScript type checking**:
  ```bash
  npm run typecheck
  ```
  *(Executes `tsc --noEmit` across all application and test files under strict mode).*

- **Run ESLint verification**:
  ```bash
  npm run lint
  ```
  *(Checks Next.js App Router rules and React 19 compiler lint rules).*

- **Verify production build**:
  ```bash
  npm run build
  ```
  *(Compiles the Next.js application using Turbopack, validating static generation and route configurations).*

---

## Limitations & Medical Disclaimer

> **Important Public Health Notice**:
> SmogShield AI is an informational environmental awareness and decision-support tool. It does **not** provide medical advice, diagnosis, or treatment.
>
> - Air quality metrics and 24-hour predictions are based on mathematical and meteorological models provided by Open-Meteo, which may differ from ground-level air quality at your specific street corner or indoor setting.
> - Recommendations from the Smart Activity Planner and AI Assistant are general risk-reduction suggestions; they cannot guarantee that outdoor exertion is completely safe for any specific individual.
> - Anyone experiencing symptoms such as difficulty breathing, severe coughing, asthma attacks, or chest tightness should seek immediate professional medical attention.

---

## Screenshots & Demo

- **Live Application**: [https://smogshield-ai-mu.vercel.app](https://smogshield-ai-mu.vercel.app/)
- **Interface Previews**: The application is publicly deployed with the complete premium dark glassmorphism interface. Explore the live dashboard, AI assistant, and activity planner directly at the production URL.
- **Demo Video**: *Pending* (Video demonstration will be linked once available).

---

## Repository Status

This repository is prepared for evaluation. No license file is currently included in the repository.
