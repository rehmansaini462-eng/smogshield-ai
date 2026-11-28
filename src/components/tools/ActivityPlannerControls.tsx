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
      <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={legend}>
        {options.map((opt) => {
          const id = `${name}-${String(opt.value)}`;
          const isSelected = opt.value === selected;
          return (
            <label
              key={String(opt.value)}
              htmlFor={id}
              className={`flex cursor-pointer flex-col rounded-lg border px-4 py-2.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-400 ${
                isSelected
                  ? "border-teal-500/40 bg-teal-500/10 text-teal-300"
                  : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600 hover:text-slate-100"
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
              <span className="text-sm font-medium">{opt.label}</span>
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
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
      aria-label="Activity planner controls"
    >
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-400">
        Plan Your Outdoor Activity
      </h2>

      <div className="flex flex-col gap-5">
        <SegmentGroup
          legend="Health Profile"
          options={PROFILE_OPTIONS}
          selected={value.profile}
          name="profile"
          onSelect={(profile) => onChange({ ...value, profile })}
        />

        <SegmentGroup
          legend="Activity Intensity"
          options={INTENSITY_OPTIONS}
          selected={value.activity}
          name="activity"
          onSelect={(activity) => onChange({ ...value, activity })}
        />

        <SegmentGroup
          legend="Duration"
          options={DURATION_OPTIONS}
          selected={value.durationHours}
          name="duration"
          onSelect={(durationHours) => onChange({ ...value, durationHours })}
        />
      </div>
    </div>
  );
}
