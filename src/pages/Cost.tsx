import { External, PageHeader, Section, Table } from '../components/ui'
import { pricing } from '../content'
import { ko } from '../i18n/ko'

const t = ko.cost
export function Cost() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.title} lead={t.lead} />
      <Table caption={t.title} head={t.head} rows={t.rows} />
      <Section title={t.paid}>
        <p>{t.paidDesc}</p>
        {pricing.items.length > 0 && (
          <div className="mt-5 space-y-2">
            <Table caption={t.example} head={t.priceHead} rows={pricing.items.map((p) => [<External href={p.url}>{p.name}</External>, p.price, p.unit])} />
            <p className="text-soft">{t.checked(pricing.checkedAt)}</p>
          </div>
        )}
        <p className="mt-5 font-semibold">{t.warn}</p>
        <ul className="mt-2 space-y-2">
          {pricing.officialLinks.map((l) => (
            <li key={l.url}>
              <External href={l.url}>{l.label}</External>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}
