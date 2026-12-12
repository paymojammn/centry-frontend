'use client';

import { ReactNode } from 'react';
import { useCurrentUser, useHasFinanceAccess } from '@/hooks/use-user';
import { NoAccess } from '@/components/layout/no-access';
import { ScreenLoader } from '@/components/screen-loader';

interface FinanceGuardProps {
  children: ReactNode;
}

export function FinanceGuard({ children }: FinanceGuardProps) {
  const { isLoading } = useCurrentUser();
  // Finance role, org owner/admin, superuser, or any finance permission
  // (initiator / approver / manager roles included) — see useHasFinanceAccess.
  const isFinanceOrAdmin = useHasFinanceAccess();

  if (isLoading) {
    return <ScreenLoader />;
  }

  if (!isFinanceOrAdmin) {
    return (
      <NoAccess
        title="Finance Access Required"
        description="This section is restricted to finance team members: the finance role, organization owners and admins, or a role with payment permissions (initiator, approver, manager). Ask an organization owner to change your role under Organizations › Members."
        feature="Finance"
      />
    );
  }

  return <>{children}</>;
}
