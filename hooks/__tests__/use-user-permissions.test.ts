import { describe, it, expect } from 'vitest';
import {
  membershipHasPermission,
  userHasFinanceAccess,
  userHasPermission,
} from '@/hooks/use-user';

const org = (membership_role: string, permissions: Record<string, Record<string, boolean>> = {}) => ({
  id: 'org1',
  name: 'Acme',
  slug: 'acme',
  membership_role,
  permissions,
});

const user = (role: string, over: Record<string, unknown> = {}) => ({
  role: '',
  is_superuser: false,
  organizations: [org(role)],
  ...over,
});

describe('membershipHasPermission', () => {
  it('grants owners and admins everything', () => {
    expect(membershipHasPermission('owner', {}, 'payments.create')).toBe(true);
    expect(membershipHasPermission('admin', {}, 'invoices.collect')).toBe(true);
  });

  it('falls back to role defaults when the app has no explicit grant', () => {
    expect(membershipHasPermission('initiator', {}, 'payments.create')).toBe(true);
    expect(membershipHasPermission('approver', {}, 'payments.approve')).toBe(true);
    expect(membershipHasPermission('member', {}, 'payments.create')).toBe(false);
    // "collect" is not a default of any role: it needs an explicit grant.
    expect(membershipHasPermission('initiator', {}, 'invoices.collect')).toBe(false);
  });

  it('lets an explicit per-app grant override the role default', () => {
    expect(membershipHasPermission('member', { invoices: { collect: true } }, 'invoices.collect')).toBe(true);
    expect(membershipHasPermission('initiator', { payments: { create: false } }, 'payments.create')).toBe(false);
  });
});

describe('userHasPermission', () => {
  it('is false without a user', () => {
    expect(userHasPermission(null, 'payments.create')).toBe(false);
  });

  it('grants superusers everything even without a membership', () => {
    expect(userHasPermission({ is_superuser: true, organizations: [] }, 'payments.create')).toBe(true);
  });

  it('uses role defaults, not just owner/admin, for the pay and collect buttons', () => {
    expect(userHasPermission(user('initiator'), 'payments.create')).toBe(true);
    expect(userHasPermission(user('member'), 'payments.create')).toBe(false);
    expect(userHasPermission(user('member', { organizations: [org('member', { invoices: { collect: true } })] }), 'invoices.collect')).toBe(true);
  });
});

describe('userHasFinanceAccess', () => {
  it('admits the finance role, owners/admins and superusers', () => {
    expect(userHasFinanceAccess(user('member', { role: 'finance' }))).toBe(true);
    expect(userHasFinanceAccess(user('owner'))).toBe(true);
    expect(userHasFinanceAccess(user('viewer', { is_superuser: true }))).toBe(true);
  });

  it('admits maker-checker roles but not plain members or viewers', () => {
    expect(userHasFinanceAccess(user('initiator'))).toBe(true);
    expect(userHasFinanceAccess(user('approver'))).toBe(true);
    expect(userHasFinanceAccess(user('manager'))).toBe(true);
    expect(userHasFinanceAccess(user('member'))).toBe(false);
    expect(userHasFinanceAccess(user('viewer'))).toBe(false);
  });
});
