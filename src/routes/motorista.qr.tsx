import { createFileRoute } from '@tanstack/react-router';
import { DriverApp } from '@/components/driver/driver-app';
import { RequireRole } from '@/components/require-role';

export const Route = createFileRoute('/motorista/qr')({
  head: () => ({ meta: [{ title: 'Identificar veículo | SS Telemática' }] }),
  component: () => (
    <RequireRole role="motorista">
      <DriverApp view="qr" />
    </RequireRole>
  ),
});
