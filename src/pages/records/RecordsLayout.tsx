import { NavLink, Outlet } from 'react-router'
import { PageHeader } from '../../components/ui'
import { ko } from '../../i18n/ko'

const t = ko.records
export function RecordsLayout() {
  return (
    <>
      <PageHeader title={t.title} lead={t.lead}>
        <nav aria-label={t.title} className="mt-6 flex flex-wrap gap-2 border-b border-line pb-3">
          {(
            [
              ['/records', t.tabs.overview],
              ['/records/cards', t.tabs.cards],
              ['/records/compare', t.tabs.compare],
              ['/records/data', t.tabs.data],
            ] as const
          ).map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => `inline-flex min-h-11 items-center rounded-xl px-4 ${isActive ? 'bg-ink font-semibold text-cream' : 'hover:bg-gold-pale'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
      </PageHeader>
      <Outlet />
    </>
  )
}
