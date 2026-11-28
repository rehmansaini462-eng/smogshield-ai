import type { AqiCategoryInfo } from "@/types/air-quality";

const UNAVAILABLE_CATEGORY: AqiCategoryInfo = {
  id: "unavailable",
  label: "Unavailable",
  rangeLabel: "N/A",
  description:
    "Live US AQI data is currently unavailable or outside the standard 0–500 scale.",
  healthGuidance:
    "Check back shortly or rely on local public health advisories before planning strenuous outdoor activity.",
};

export function classifyUsAqi(
  usAqi: number | null | undefined
): AqiCategoryInfo {
  if (
    usAqi === null ||
    usAqi === undefined ||
    !Number.isFinite(usAqi) ||
    usAqi < 0 ||
    usAqi > 500
  ) {
    return UNAVAILABLE_CATEGORY;
  }

  const rounded = Math.round(usAqi);

  if (rounded <= 50) {
    return {
      id: "good",
      label: "Good",
      rangeLabel: "0–50",
      description:
        "Air quality is satisfactory, and air pollution poses little or no risk.",
      healthGuidance:
        "Ideal conditions for outdoor exercise, walking, and ventilating indoor spaces.",
    };
  }

  if (rounded <= 100) {
    return {
      id: "moderate",
      label: "Moderate",
      rangeLabel: "51–100",
      description:
        "Air quality is acceptable, though sensitive individuals may experience minor symptoms.",
      healthGuidance:
        "Most people can be active outdoors. Unusually sensitive individuals should monitor symptoms.",
    };
  }

  if (rounded <= 150) {
    return {
      id: "sensitive",
      label: "Unhealthy for Sensitive Groups",
      rangeLabel: "101–150",
      description:
        "Members of sensitive groups (children, older adults, asthma or heart patients) may experience health effects.",
      healthGuidance:
        "Sensitive groups should reduce prolonged or heavy outdoor exertion and keep rescue medication handy.",
    };
  }

  if (rounded <= 200) {
    return {
      id: "unhealthy",
      label: "Unhealthy",
      rangeLabel: "151–200",
      description:
        "Everyone may begin to experience health effects; sensitive groups may experience more serious effects.",
      healthGuidance:
        "Limit prolonged outdoor exertion, wear a well-fitted N95/KN95 mask outdoors, and keep windows closed.",
    };
  }

  if (rounded <= 300) {
    return {
      id: "very-unhealthy",
      label: "Very Unhealthy",
      rangeLabel: "201–300",
      description:
        "Health alert: the risk of health effects is increased for everyone.",
      healthGuidance:
        "Avoid outdoor physical activity, run indoor air purifiers if available, and use an N95 mask if travel is essential.",
    };
  }

  return {
    id: "hazardous",
    label: "Hazardous",
    rangeLabel: "301–500",
    description:
      "Health warning of emergency conditions: everyone is more likely to be affected.",
    healthGuidance:
      "Remain indoors with windows sealed and air filtration active. Avoid all non-essential outdoor exposure.",
  };
}
