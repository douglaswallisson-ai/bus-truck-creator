import { createFileRoute } from "@tanstack/react-router";
import { RotaScreen } from "@/components/driver/rota";
import { RequireRole } from "@/components/require-role";

export const Route = createFileRoute("/motorista/rota")({
  validateSearch: (s: Record<string, unknown>): { id: string } => ({ id: String(s["id"] ?? "") }),
  head: () => ({ meta: [{ title: "Minha rota | SS Telemática" }] }),
  component: Tela,
});

function Tela() {
  const { id } = Route.useSearch();
  return (
    <RequireRole role="motorista">
      <RotaScreen id={id} />
    </RequireRole>
  );
}
