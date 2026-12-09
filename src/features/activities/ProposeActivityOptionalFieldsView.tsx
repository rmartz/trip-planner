"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TransportationMode } from "@/lib/types/activity";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

/** The optional proposal fields, as the raw strings the inputs hold. */
export interface ProposeActivityOptionalFieldsValues {
  groupSizeMin: string;
  groupSizeMax: string;
  costPerPerson: string;
  transport: TransportationMode | "";
}

export interface ProposeActivityOptionalFieldsViewProps {
  values: ProposeActivityOptionalFieldsValues;
  onChange: (values: ProposeActivityOptionalFieldsValues) => void;
  groupSizeError?: string;
  costError?: string;
}

const TRANSPORT_OPTIONS: {
  value: TransportationMode | "";
  label: string;
}[] = [
  { value: "", label: SCREEN_ACTIVITIES_COPY.transportNone },
  {
    value: TransportationMode.Walking,
    label: SCREEN_ACTIVITIES_COPY.transportWalking,
  },
  {
    value: TransportationMode.PublicTransit,
    label: SCREEN_ACTIVITIES_COPY.transportPublicTransit,
  },
  {
    value: TransportationMode.Private,
    label: SCREEN_ACTIVITIES_COPY.transportPrivate,
  },
];

/** Group size, cost and transport fields of the activity proposal form. */
export function ProposeActivityOptionalFieldsView({
  costError,
  groupSizeError,
  onChange,
  values,
}: ProposeActivityOptionalFieldsViewProps) {
  return (
    <>
      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="group-size-min">
            {SCREEN_ACTIVITIES_COPY.groupSizeMinLabel}
          </Label>
          <Input
            id="group-size-min"
            type="number"
            min={1}
            step={1}
            value={values.groupSizeMin}
            onChange={(e) => {
              onChange({ ...values, groupSizeMin: e.target.value });
            }}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="group-size-max">
            {SCREEN_ACTIVITIES_COPY.groupSizeMaxLabel}
          </Label>
          <Input
            id="group-size-max"
            type="number"
            min={1}
            step={1}
            value={values.groupSizeMax}
            onChange={(e) => {
              onChange({ ...values, groupSizeMax: e.target.value });
            }}
          />
        </div>
      </div>
      {groupSizeError !== undefined && (
        <p className="text-sm text-destructive">{groupSizeError}</p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cost-per-person">
          {SCREEN_ACTIVITIES_COPY.costLabel}
        </Label>
        <Input
          id="cost-per-person"
          type="number"
          min={0}
          step={0.01}
          value={values.costPerPerson}
          onChange={(e) => {
            onChange({ ...values, costPerPerson: e.target.value });
          }}
        />
        {costError !== undefined && (
          <p className="text-sm text-destructive">{costError}</p>
        )}
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm font-medium leading-none">
          {SCREEN_ACTIVITIES_COPY.transportLabel}
        </legend>
        <div className="flex flex-col gap-1 mt-1">
          {TRANSPORT_OPTIONS.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-1.5 text-sm">
              <input
                type="radio"
                name="transport"
                value={value}
                checked={values.transport === value}
                onChange={() => {
                  onChange({ ...values, transport: value });
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
