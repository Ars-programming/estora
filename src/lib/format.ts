import type { Availability, ListingStatus, PropertyType } from "./types";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat("en-US");

export function formatPrice(price: number, status: ListingStatus): string {
  return status === "rent" ? `${usd.format(price)} / month` : usd.format(price);
}

export function formatCompactPrice(price: number): string {
  return compactUsd.format(price);
}

export function formatArea(m2: number): string {
  return `${integer.format(m2)} m²`;
}

export function squareFeet(m2: number): number {
  return Math.round(m2 * 10.7639);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export const TYPE_LABEL: Record<PropertyType, string> = {
  apartment: "Apartment",
  villa: "Villa",
  house: "House",
  penthouse: "Penthouse",
};

export const TYPE_LABEL_PLURAL: Record<PropertyType, string> = {
  apartment: "Apartments",
  villa: "Villas",
  house: "Houses",
  penthouse: "Penthouses",
};

export const STATUS_LABEL: Record<ListingStatus, string> = {
  sale: "For sale",
  rent: "For rent",
};

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: "Available",
  under_offer: "Under offer",
  sold: "Sold",
  rented: "Rented",
};

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
