"use client";

import { useRouter } from "next/navigation";
import { AppShell } from "@/features/nav";
import { useCreateTrip } from "@/features/trips";
import { CreateTripPageView } from "./CreateTripPageView";
import { CREATE_TRIP_PAGE_COPY } from "./copy";

export default function CreateTripPage() {
  const router = useRouter();
  const { mutate, isError, isPending } = useCreateTrip();

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: CREATE_TRIP_PAGE_COPY.pageTitle,
        onBack: () => {
          router.back();
        },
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
        isSubmitting={isPending}
        submitError={
          isError ? CREATE_TRIP_PAGE_COPY.errorCreateFailed : undefined
        }
      />
    </AppShell>
  );
}
