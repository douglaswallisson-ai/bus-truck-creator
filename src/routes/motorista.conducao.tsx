import { createFileRoute } from "@tanstack/react-router";
import { DriverApp } from "@/components/driver/driver-app";
import { RequireRole } from "@/components/require-role";

export const Route = createFileRoute("/motorista/conducao")({
  head: () => ({ meta: [{ title: "Minha condução | SS Telemática" }] }),
  component: () => (
    <RequireRole role="motorista">
      <DriverApp view="conducao" />
    </RequireRole>
  ),
});
