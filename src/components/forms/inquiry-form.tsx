"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { inquirySchema, type InquiryFormValues } from "@/lib/validation";
import { sendInquiry } from "@/server/public-forms";
import { useSubmission } from "@/lib/use-submission";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "./form-field";
import { FormError, FormSuccess } from "./form-status";
import { Honeypot } from "./honeypot";
import { PrivacyNote } from "./privacy-note";

export interface InquiryOption {
  slug: string;
  name: string;
  city: string;
}

export function InquiryForm({ options, defaultProperty }: { options: InquiryOption[]; defaultProperty: string }) {
  // Visited listings stay mounted (hidden) under Cache Components, so ids must be unique per instance.
  const uid = useId();
  const { state, errorMessage, submit, honeypot, reset: startAgain } = useSubmission(sendInquiry);
  const selected = options.find((option) => option.slug === defaultProperty);

  // The selected property must be one of the known listings.
  const schema = useMemo(() => {
    const slugs = new Set(options.map((option) => option.slug));
    return inquirySchema.extend({
      property: z.string().refine((value) => slugs.has(value), { message: "Please select a property from the list." }),
    });
  }, [options]);

  const defaults: InquiryFormValues = {
    name: "",
    email: "",
    phone: "",
    property: defaultProperty,
    message: selected ? `I would like to learn more about ${selected.name} in ${selected.city}.` : "",
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InquiryFormValues>({ resolver: zodResolver(schema), defaultValues: defaults, mode: "onTouched" });

  const onSubmit = handleSubmit((values) => submit(values, () => reset(defaults)));

  const errorCount = Object.keys(errors).length;

  if (state === "success") return <FormSuccess title="Your inquiry was received" onReset={startAgain} />;

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby={`${uid}-title`} className="flex flex-col gap-6" data-testid="inquiry-form">
      <div>
        <p className="eyebrow">Private inquiry</p>
        <h2 id={`${uid}-title`} className="mt-3 font-serif text-title-lg leading-tight">
          Request details
        </h2>
        <PrivacyNote className="mt-3" />
      </div>
      <Honeypot ref={honeypot} />

      {errorCount > 0 ? (
        <p role="alert" className="text-copy text-danger">
          Please correct {errorCount === 1 ? "the highlighted field" : `the ${errorCount} highlighted fields`}.
        </p>
      ) : null}

      <FormField id={`${uid}-name`} label="Full name" error={errors.name?.message}>
        <input
          id={`${uid}-name`}
          type="text"
          autoComplete="name"
          className="field-input"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy(`${uid}-name`, !!errors.name)}
          {...register("name")}
        />
      </FormField>
      <FormField id={`${uid}-email`} label="Email" error={errors.email?.message}>
        <input
          id={`${uid}-email`}
          type="email"
          autoComplete="email"
          inputMode="email"
          className="field-input"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy(`${uid}-email`, !!errors.email)}
          {...register("email")}
        />
      </FormField>
      <FormField id={`${uid}-phone`} label="Phone" optional error={errors.phone?.message}>
        <input
          id={`${uid}-phone`}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          className="field-input"
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={describedBy(`${uid}-phone`, !!errors.phone)}
          {...register("phone")}
        />
      </FormField>
      <FormField id={`${uid}-property`} label="Property" error={errors.property?.message}>
        <select
          id={`${uid}-property`}
          className="field-input select-chevron cursor-pointer"
          aria-invalid={errors.property ? true : undefined}
          aria-describedby={describedBy(`${uid}-property`, !!errors.property)}
          {...register("property")}
        >
          <option value="">Select a property</option>
          {options.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name} — {option.city}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id={`${uid}-message`} label="Message" error={errors.message?.message}>
        <textarea
          id={`${uid}-message`}
          rows={5}
          className="field-input resize-y"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy(`${uid}-message`, !!errors.message)}
          {...register("message")}
        />
      </FormField>
      <Button type="submit" size="lg" disabled={state === "submitting"} className="w-full">
        {state === "submitting" ? "Sending…" : "Send inquiry"}
      </Button>
      {state === "error" ? <FormError message={errorMessage} /> : null}
    </form>
  );
}
