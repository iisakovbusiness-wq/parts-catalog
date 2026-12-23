"use client";

import Form from "next/form";
import { type ReactNode, useEffect, useRef } from "react";

interface Props {
  /** The address the fields inside were filled from. */
  address: string;
  children: ReactNode;
}

/**
 * A plain GET form. With JavaScript, next/form turns the request into a soft navigation, and the
 * fields stay on the page as they are. So whenever the address changes, for example because a
 * filter was removed by its link, they are set back to what the address says.
 */
export function FilterForm({ address, children }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const shown = useRef(address);

  useEffect(() => {
    if (shown.current === address) return;
    shown.current = address;
    form.current?.reset();
  }, [address]);

  return (
    <Form ref={form} action="/" prefetch={false} role="search" aria-label="Bauteile">
      {children}
    </Form>
  );
}
