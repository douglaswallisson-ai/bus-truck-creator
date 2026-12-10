import { createFileRoute } from '@tanstack/react-router';
import { Telemetry } from '@/components/telemetry';
import { RequireRole } from '@/components/require-role';

export const Route = createFileRoute('/mais')({
  head: () => ({ meta: [{ title: 'Mais | SS Telemática' }] }),
  component: () => (
    <RequireRole role="gestor">
      <Telemetry view="Mais" />
    </RequireRole>
  ),
});
