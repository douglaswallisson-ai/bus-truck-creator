import { createFileRoute } from "@tanstack/react-router";
import { DriverApp } from "@/components/driver/driver-app";
import { RequireRole } from "@/components/require-role";

export const Route = createFileRoute("/motorista/eventos")({
  head: () => ({ meta: [{ title: "Meus eventos | SS Telemática" }] }),
  component: () => (
    <RequireRole role="motorista">
      <DriverApp view="eventos" />
    </RequireRole>
  ),
});
