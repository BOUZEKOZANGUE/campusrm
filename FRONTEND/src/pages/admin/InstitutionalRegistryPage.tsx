import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getInstitutionalRegistry, type RegistryEntry } from '@/api/admin';
import { Badge, Input, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError, type Role } from '@/types/api';

const ROLE_LABELS: Record<Role, string> = {
  STUDENT:           'Student',
  FACULTY:           'Faculty',
  STAFF:             'Staff',
  ADMIN:             'Admin',
  LIBRARIAN:         'Librarian',
  LAB_MANAGER:       'Lab Manager',
  EQUIPMENT_MANAGER: 'Equipment Manager',
  BUS_MANAGER:       'Bus Manager',
};

type BadgeColor = 'blue' | 'green' | 'yellow' | 'red' | 'gray';

const ROLE_COLORS: Record<Role, BadgeColor> = {
  STUDENT:           'blue',
  FACULTY:           'green',
  STAFF:             'yellow',
  ADMIN:             'red',
  LIBRARIAN:         'gray',
  LAB_MANAGER:       'green',
  EQUIPMENT_MANAGER: 'yellow',
  BUS_MANAGER:       'gray',
};

const ROLE_ORDER: Role[] = [
  'STUDENT', 'FACULTY', 'STAFF', 'LIBRARIAN', 'LAB_MANAGER', 'EQUIPMENT_MANAGER', 'BUS_MANAGER', 'ADMIN',
];

const SUMMARY_LABELS: { role: Role; emoji: string }[] = [
  { role: 'STUDENT',           emoji: '🎓' },
  { role: 'FACULTY',           emoji: '👩‍🏫' },
  { role: 'STAFF',             emoji: '🏢' },
  { role: 'LIBRARIAN',         emoji: '📚' },
  { role: 'LAB_MANAGER',       emoji: '🔬' },
  { role: 'EQUIPMENT_MANAGER', emoji: '🔧' },
  { role: 'BUS_MANAGER',       emoji: '🚌' },
];

export function InstitutionalRegistryPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const handleSearch = (value: string) => {
    setSearch(value);
    clearTimeout((handleSearch as any)._timer);
    (handleSearch as any)._timer = setTimeout(() => setDebouncedSearch(value), 300);
  };

  const registryQuery = useQuery({
    queryKey: ['admin', 'registry', debouncedSearch],
    queryFn: () => getInstitutionalRegistry(debouncedSearch || undefined),
  });

  const entries: RegistryEntry[] = registryQuery.data?.data ?? [];

  const countByRole = (role: Role) => entries.filter((e) => e.role === role).length;

  const columns: Column<RegistryEntry>[] = [
    { header: 'School ID',  accessor: (e) => <span className="font-mono text-xs font-semibold text-gray-700">{e.schoolId}</span> },
    { header: 'Full Name',  accessor: (e) => e.name },
    { header: 'Email',      accessor: (e) => <span className="text-sm text-gray-600">{e.email}</span> },
    {
      header: 'Role',
      accessor: (e) => (
        <Badge color={ROLE_COLORS[e.role] ?? 'gray'}>{ROLE_LABELS[e.role] ?? e.role}</Badge>
      ),
    },
    { header: 'Department', accessor: (e) => e.department ?? '—' },
  ];

  const sortedEntries = [...entries].sort((a, b) => {
    const ra = ROLE_ORDER.indexOf(a.role);
    const rb = ROLE_ORDER.indexOf(b.role);
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Institutional Registry</h1>
        <p className="text-sm text-gray-500">
          Pre-approved institutional members. A matching School ID is required to create an account.
        </p>
      </div>

      {/* Summary cards */}
      {!registryQuery.isLoading && entries.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {SUMMARY_LABELS.map(({ role, emoji }) => (
            <div key={role} className="rounded-lg border border-gray-200 bg-white p-3 text-center shadow-sm">
              <p className="text-xl">{emoji}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{countByRole(role)}</p>
              <p className="text-xs text-gray-500">{ROLE_LABELS[role]}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="max-w-sm">
        <Input
          label="Search registry"
          placeholder="Name, School ID, email, role or department…"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      {registryQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : registryQuery.isError ? (
        <ErrorState
          message={registryQuery.error instanceof ApiError ? registryQuery.error.message : 'Unable to load registry.'}
          onRetry={() => void registryQuery.refetch()}
        />
      ) : sortedEntries.length === 0 ? (
        <EmptyState
          title={debouncedSearch ? 'No matches found' : 'Registry is empty'}
          description={
            debouncedSearch
              ? `No registry entries match "${debouncedSearch}".`
              : 'Run the seed script to populate the registry.'
          }
        />
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500">{sortedEntries.length} {sortedEntries.length === 1 ? 'entry' : 'entries'}</p>
          <Table columns={columns} data={sortedEntries} rowKey={(e) => e._id} />
        </div>
      )}
    </div>
  );
}
