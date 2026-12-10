import { createFileRoute } from '@tanstack/react-router';
import { DriverApp } from '@/components/driver/driver-app';
import { RequireRole } from '@/components/require-role';

export const Route = createFileRoute('/motorista/ponto')({
  head: () => ({ meta: [{ title: 'Ponto digital | SS Telemática' }] }),
  component: () => (
    <RequireRole role="motorista">
      <DriverApp view="ponto" />
    </RequireRole>
  ),
});
