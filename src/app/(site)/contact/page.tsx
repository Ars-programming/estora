import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { SITE_IMAGES } from "@/data/images";
import { PageIntro } from "@/components/ui/page-intro";
import { ContactForm } from "@/components/forms/contact-form";
import { PropertyImage } from "@/components/ui/property-image";

const description =
  "Contact the ESTORA demonstration studio. Contact details and office location are sample content. The form reaches the people who run this site.";

export const metadata: Metadata = pageMetadata({ title: "Contact", description, path: "/contact" });

export default function ContactPage() {
  const { contact } = siteConfig;
  const details = [
    { Icon: Mail, label: "Email (sample)", value: contact.email },
    { Icon: Phone, label: "Telephone (sample)", value: contact.phone },
    { Icon: Clock, label: "Hours (sample)", value: contact.hours },
  ];

  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title={
          <>
            Begin a <em className="italic">conversation.</em>
          </>
        }
        description="Whether you are buying, renting or simply exploring, tell us here. ESTORA is a fictional brand and the details below are samples, but the form reaches the people who run this site."
      />

      <section aria-label="Contact details and form" className="container-site grid gap-16 pb-section lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <ul className="border-t border-stone">
            {details.map(({ Icon, label, value }) => (
              <li key={label} className="flex gap-5 border-b border-stone py-6">
                <Icon aria-hidden="true" strokeWidth={1.3} className="mt-1 size-5 shrink-0 text-bronze-deep" />
                <div>
                  <p className="text-label font-semibold uppercase tracking-[0.2em] text-muted">{label}</p>
                  <p className="mt-1 font-serif text-title-sm">{value}</p>
                </div>
              </li>
            ))}
            <li className="flex gap-5 border-b border-stone py-6">
              <MapPin aria-hidden="true" strokeWidth={1.3} className="mt-1 size-5 shrink-0 text-bronze-deep" />
              <div>
                <p className="text-label font-semibold uppercase tracking-[0.2em] text-muted">Studio (fictional)</p>
                <address className="mt-1 font-serif text-title-sm not-italic leading-snug">
                  {contact.office.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </div>
            </li>
          </ul>
          <p className="mt-6 text-small leading-relaxed text-muted">
            The email address uses the reserved <code>.example</code> domain and the phone number is from the reserved
            555-01xx fictional range, so neither reaches a real person.
          </p>
          <div className="relative mt-10 hidden aspect-[4/3] overflow-hidden bg-stone-soft lg:block">
            <PropertyImage src={SITE_IMAGES.contact.src} alt={SITE_IMAGES.contact.alt} fill sizes="40vw" className="object-cover" />
          </div>
        </div>

        <div className="border border-stone self-start bg-paper p-6 sm:p-10 lg:col-span-7">
          <ContactForm />
        </div>
      </section>
    </>
  );
}
