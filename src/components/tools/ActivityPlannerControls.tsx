"use client";

import type {
  ActivityDurationHours,
  ActivityIntensity,
  ActivityPlanInput,
  ActivityProfile,
} from "@/types/air-quality";

interface ActivityPlannerControlsProps {
  value: ActivityPlanInput;
  onChange: (next: ActivityPlanInput) => void;
}

interface SegmentOption<T> {
  value: T;
  label: string;
  description: string;
}

const PROFILE_OPTIONS: SegmentOption<ActivityProfile>[] = [
  {
    value: "general",
    label: "General Public",
    description: "No known respiratory conditions",
  },
  {
    value: "sensitive",
    label: "Sensitive Groups",
    description: "Children, older adults, heart or lung conditions",
  },
];

const INTENSITY_OPTIONS: SegmentOption<ActivityIntensity>[] = [
  {
    value: "light",
    label: "Light",
    description: "Walking, stretching, casual cycling",
  },
  {
    value: "vigorous",
    label: "Vigorous",
    description: "Running, intense cycling, sports",
  },
];

const DURATION_OPTIONS: SegmentOption<ActivityDurationHours>[] = [
  { value: 1, label: "1 hour", description: "" },
  { value: 2, label: "2 hours", description: "" },
  { value: 3, label: "3 hours", description: "" },
];

function SegmentGroup<T extends string | number>({
  legend,
  options,
  selected,
  name,
  onSelect,
}: {
  legend: string;
  options: SegmentOption<T>[];
  selected: T;
  name: string;
  onSelect: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={legend}>
        {options.map((opt) => {
          const id = `${name}-${String(opt.value)}`;
          const isSelected = opt.value === selected;
          return (
            <label
              key={String(opt.value)}
              htmlFor={id}
              className={`flex cursor-pointer flex-col rounded-xl border px-4 py-2.5 transition-all duration-200 focus-within:outline-none focus-within:ring-2 focus-within:ring-cyan-400 ${
                isSelected
                  ? "border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 to-cyan-500/5 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                  : "border-white/[0.08] bg-slate-900/60 text-slate-300 hover:border-white/[0.15] hover:bg-slate-800/70 hover:text-white"
              }`}
            >
              <input
                type="radio"
                id={id}
                name={name}
                value={String(opt.value)}
                checked={isSelected}
                onChange={() => onSelect(opt.value)}
                className="sr-only"
                aria-describedby={opt.description ? `${id}-desc` : undefined}
              />
              <span className="text-sm font-semibold tracking-tight">{opt.label}</span>
              {opt.description ? (
                <span
                  id={`${id}-desc`}
                  className="mt-0.5 text-xs text-slate-400"
                >
                  {opt.description}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ActivityPlannerControls({
  value,
  onChange,
}: ActivityPlannerControlsProps) {
  return (
    <div
      className="rounded-2xl border border-white/[0.08] bg-[#0b1120]/75 p-5 sm:p-6 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)] space-y-6"
      aria-label="Activity planner controls"
    >
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
          Plan Your Outdoor Activity
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Configure your activity profile to calculate the lowest predicted exposure window across 24 hours.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <SegmentGroup
          legend="Duration"
          options={DURATION_OPTIONS}
          selected={value.durationHours}
          name="activity-duration"
          onSelect={(durationHours) => onChange({ ...value, durationHours })}
        />

        <SegmentGroup
          legend="Profile"
          options={PROFILE_OPTIONS}
          selected={value.profile}
          name="activity-profile"
          onSelect={(profile) => onChange({ ...value, profile })}
        />

        <SegmentGroup
          legend="Intensity"
          options={INTENSITY_OPTIONS}
          selected={value.activity}
          name="activity-intensity"
          onSelect={(activity) => onChange({ ...value, activity })}
        />
      </div>
    </div>
  );
}
