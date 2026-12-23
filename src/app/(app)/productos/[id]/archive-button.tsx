"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setProductActiveAction } from "@/server/actions/products";

export function ArchiveProductButton({ productId, active }: { productId: string; active: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="secondary"
      className={active ? "text-red-700" : undefined}
      disabled={pending}
      onClick={() => {
        if (active && !window.confirm("¿Archivar este producto? Dejará de aparecer en el menú.")) return;
        startTransition(async () => {
          const result = await setProductActiveAction(productId, !active);
          if (result.ok) router.push("/productos");
          else if (result.message) alert(result.message);
        });
      }}
    >
      {active ? "Archivar producto" : "Restaurar producto"}
    </Button>
  );
}
