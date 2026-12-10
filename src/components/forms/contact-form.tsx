"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { contactSchema, type ContactFormValues } from "@/lib/validation";
import { sendContact } from "@/server/public-forms";
import { useSubmission } from "@/lib/use-submission";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "./form-field";
import { FormError, FormSuccess } from "./form-status";
import { Honeypot } from "./honeypot";
import { PrivacyNote } from "./privacy-note";

const EMPTY: ContactFormValues = { name: "", email: "", subject: "", message: "" };

export function ContactForm() {
  const { state, errorMessage, submit, honeypot, reset: startAgain } = useSubmission(sendContact);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
    shouldFocusError: true,
  });

  const onSubmit = handleSubmit((values) => submit(values, () => reset(EMPTY)));

  const errorCount = Object.keys(errors).length;

  if (state === "success") return <FormSuccess title="Your message was received" onReset={startAgain} />;

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby="contact-form-title" className="flex flex-col gap-7" data-testid="contact-form">
      <div>
        <h2 id="contact-form-title" className="font-serif text-title-lg leading-tight">
          Send a message
        </h2>
        <PrivacyNote className="mt-3" />
      </div>
      <Honeypot ref={honeypot} />

      {errorCount > 0 ? (
        <p role="alert" className="text-copy text-danger">
          Please correct {errorCount === 1 ? "the highlighted field" : `the ${errorCount} highlighted fields`} below.
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField id="contact-name" label="Full name" error={errors.name?.message}>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            className="field-input"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("contact-name", !!errors.name)}
            {...register("name")}
          />
        </FormField>
        <FormField id="contact-email" label="Email" error={errors.email?.message}>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className="field-input"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("contact-email", !!errors.email)}
            {...register("email")}
          />
        </FormField>
      </div>
      <FormField id="contact-subject" label="Subject" error={errors.subject?.message}>
        <input
          id="contact-subject"
          type="text"
          className="field-input"
          aria-invalid={errors.subject ? true : undefined}
          aria-describedby={describedBy("contact-subject", !!errors.subject)}
          {...register("subject")}
        />
      </FormField>
      <FormField id="contact-message" label="Message" error={errors.message?.message} hint="Minimum 20 characters.">
        <textarea
          id="contact-message"
          rows={6}
          className="field-input resize-y"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("contact-message", !!errors.message, true)}
          {...register("message")}
        />
      </FormField>

      <div className="flex flex-col gap-5">
        <Button type="submit" size="lg" disabled={state === "submitting"} className="w-full sm:w-auto sm:self-start">
          {state === "submitting" ? "Sending…" : "Send message"}
        </Button>
        {state === "error" ? <FormError message={errorMessage} /> : null}
      </div>
    </form>
  );
}
