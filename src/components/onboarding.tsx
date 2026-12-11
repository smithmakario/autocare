"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { setOobx } from "@/lib/billing-actions";
import { GarageForm } from "@/components/garage-form";
import { FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { VehicleForm } from "@/components/vehicle-form";
import { Button } from "@/components/ui/button";

const steps = [
  {
    title: "Your cars, their garages",
    body: "You keep the cars. When one needs work, you take it to a garage. You can use more than one garage, and any car can go to any of them.",
  },
  {
    title: "Add the car you drive",
    body: "Start with one car. You can add the rest from Cars whenever you like.",
  },
  {
    title: "Add a garage you visit",
    body: "A garage is the workshop: the name, the area, and a phone number. Later you pick which of your cars went there.",
  },
  {
    title: "A visit is one job",
    body: "Open Garages, choose the workshop, and tap Fix on the car that went in. Record the parts changed and what you paid.",
  },
] as const;

export function Onboarding({ name, canWrite }: { name: string; canWrite: boolean }) {
  const path = usePathname();
  const [step, setStep] = useState(0);
  const { pending, error, submit } = useSubmit(setOobx);
  if (path.startsWith("/settings")) return null;
  const current = steps[step] ?? steps[0];
  const last = step === steps.length - 1;

  function finish() {
    const formData = new FormData();
    formData.set("enabled", "0");
    formData.set("next", "/");
    void submit(formData);
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[0.68rem] tracking-[0.18em] text-muted-foreground uppercase">
            First visit · {step + 1} of {steps.length}
          </p>
          <Link href="/settings" className="text-sm font-medium text-primary">
            Settings
          </Link>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {steps.map((item, index) => (
            <span key={item.title} className={`h-1 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
        <div className="mt-8 flex flex-1 flex-col">
          <h1 className="font-heading text-3xl tracking-tight">{current.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {step === 0 ? `${name}, ${current.body.charAt(0).toLowerCase()}${current.body.slice(1)}` : current.body}
          </p>
          {step === 1 && canWrite ? (
            <div className="mt-6">
              <VehicleForm triggerClassName="h-12 w-full" />
            </div>
          ) : null}
          {step === 2 && canWrite ? (
            <div className="mt-6">
              <GarageForm triggerClassName="h-12 w-full" />
            </div>
          ) : null}
          {!canWrite && step > 0 && step < 3 ? (
            <p className="mt-6 rounded-2xl border bg-card px-4 py-3 text-sm leading-relaxed">
              Subscribe for ₦1,000 a year, then add cars and the garages you visit. You can turn this introduction on
              again from Settings.
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <FormError message={error} />
          {last ? (
            <Button type="button" className="h-12 text-base" disabled={pending} onClick={finish}>
              {pending ? "Saving…" : "Go to my cars"}
            </Button>
          ) : (
            <Button type="button" className="h-12 text-base" onClick={() => setStep((value) => value + 1)}>
              Continue
            </Button>
          )}
          {last ? null : (
            <button type="button" className="h-11 text-sm text-muted-foreground" disabled={pending} onClick={finish}>
              Skip the introduction
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
