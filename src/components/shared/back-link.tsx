import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shared “Back to …” control — matches login “Back to sign in”. */
const backLinkClassName =
  "h-9 px-0 text-sm text-muted-foreground hover:bg-transparent hover:text-foreground";

export function BackLink({
  href,
  label = "Back",
  onClick,
  className,
}: {
  href?: string;
  label?: string;
  onClick?: () => void;
  className?: string;
}) {
  const classes = cn(backLinkClassName, className);

  if (href) {
    return (
      <Button variant="ghost" className={classes} render={<Link href={href} />}>
        <ArrowLeft className="size-4" />
        {label}
      </Button>
    );
  }

  return (
    <Button type="button" variant="ghost" className={classes} onClick={onClick}>
      <ArrowLeft className="size-4" />
      {label}
    </Button>
  );
}
