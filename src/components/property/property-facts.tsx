import { Bath, BedDouble, Ruler } from "lucide-react";
import { formatArea, pluralize } from "@/lib/format";
import type { Property } from "@/lib/types";
import { cn } from "@/lib/cn";

export function PropertyFacts({
  property,
  className,
  size = "sm",
}: {
  property: Pick<Property, "bedrooms" | "bathrooms" | "area">;
  className?: string;
  size?: "sm" | "lg";
}) {
  const icon = size === "lg" ? "size-5" : "size-4";
  const items = [
    { Icon: BedDouble, label: pluralize(property.bedrooms, "bedroom"), short: `${property.bedrooms} bd` },
    { Icon: Bath, label: pluralize(property.bathrooms, "bathroom"), short: `${property.bathrooms} ba` },
    { Icon: Ruler, label: `${formatArea(property.area)} interior`, short: formatArea(property.area) },
  ];
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 text-muted", size === "lg" ? "text-base" : "text-small", className)}>
      {items.map(({ Icon, label, short }) => (
        <li key={label} className="inline-flex items-center gap-2">
          <Icon aria-hidden="true" strokeWidth={1.4} className={cn(icon, "text-bronze")} />
          <span className="sr-only">{label}</span>
          <span aria-hidden="true">{size === "lg" ? label : short}</span>
        </li>
      ))}
    </ul>
  );
}
