"use client";

import { useRouter } from "next/navigation";
import { AppShell } from "@/features/nav";
import { useCreateTrip } from "@/features/trips";
import { CreateTripPageView } from "./CreateTripPageView";
import { CREATE_TRIP_PAGE_COPY } from "./copy";

export default function CreateTripPage() {
  const router = useRouter();
  const { mutate, isError, isPending, isSuccess } = useCreateTrip();

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: CREATE_TRIP_PAGE_COPY.pageTitle,
        backHref: "/trips",
        backLabel: CREATE_TRIP_PAGE_COPY.backLabel,
      }}
    >
      <CreateTripPageView
        onSubmit={(input) => {
          mutate(input, {
            onSuccess: (tripId) => {
              router.push(`/trips/${tripId}`);
            },
          });
        }}
        // Stay disabled while the new trip's page loads, so a second click
        // can't create a duplicate.
        isSubmitting={isPending || isSuccess}
        submitError={
          isError ? CREATE_TRIP_PAGE_COPY.errorCreateFailed : undefined
        }
      />
    </AppShell>
  );
}
