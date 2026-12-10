"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/ui/logo";
import type { Role } from "@/lib/admin-rules";
import { authClient, reloadAt } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { LinkHint } from "./link-hint";

export function AdminHeader({ name, role }: { name: string; role: Role }) {
  const pathname = usePathname();
  const [failed, setFailed] = useState(false);
  const links = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/properties", label: "Properties" },
    { href: "/admin/inquiries", label: "Inquiries" },
    ...(role === "owner" ? [{ href: "/admin/team", label: "Team" }] : []),
    { href: "/admin/account", label: "Account" },
  ];
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  async function signOut() {
    setFailed(false);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) setFailed(true);
    else reloadAt("/admin/login");
  }

  return (
    <header className="bg-ink text-ivory" data-on-dark="">
      <div className="container-site flex flex-wrap items-center gap-x-8 gap-y-2 py-3">
        <Link href="/admin" aria-label="ESTORA admin" className="text-ivory">
          <BrandMark className="h-8 w-auto" />
        </Link>
        <nav aria-label="Admin" className="order-last -mx-1 w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
          <ul className="flex justify-between sm:justify-start">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active(href) ? "page" : undefined}
                  className={cn("relative inline-flex min-h-11 items-center px-1 text-small sm:px-3 sm:text-copy", active(href) ? "font-semibold underline underline-offset-8" : "text-ivory/80 hover:text-ivory")}
                >
                  {label}
                  <LinkHint />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-5 text-small text-ivory/80">
          <span className="hidden md:inline">{name}</span>
          <Link href="/" prefetch={false} target="_blank" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ivory">
            View site
          </Link>
          <button type="button" onClick={signOut} className="min-h-11 underline underline-offset-4 hover:text-ivory">
            Sign out
          </button>
          {failed ? <span role="alert">Could not sign out. Try again.</span> : null}
        </div>
      </div>
    </header>
  );
}
