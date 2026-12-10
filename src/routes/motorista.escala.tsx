import { createFileRoute } from '@tanstack/react-router';
import { DriverApp } from '@/components/driver/driver-app';
import { RequireRole } from '@/components/require-role';

export const Route = createFileRoute('/motorista/escala')({
  head: () => ({ meta: [{ title: 'Escala e ponto | SS Telemática' }] }),
  component: () => (
    <RequireRole role="motorista">
      <DriverApp view="escala" />
    </RequireRole>
  ),
});
