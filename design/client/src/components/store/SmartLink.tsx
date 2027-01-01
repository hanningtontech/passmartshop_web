import { AnchorHTMLAttributes, ReactNode } from "react";
import { Link } from "wouter";
import { useStore } from "@/contexts/SettingsContext";
import { resolveLink } from "@/lib/storeSettings";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: string; children: ReactNode };

/** Link that understands pages (/shop), web addresses, "whatsapp" and "call". */
export default function SmartLink({ to, children, ...rest }: Props) {
  const { settings } = useStore();
  const href = resolveLink(to || "/shop", settings.shop);
  if (href.startsWith("/")) return <Link href={href} {...rest}>{children}</Link>;
  const outside = /^https?:/i.test(href);
  return <a href={href} {...(outside ? { target: "_blank", rel: "noopener" } : {})} {...rest}>{children}</a>;
}
