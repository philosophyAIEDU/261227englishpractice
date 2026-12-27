import { MoreLink, PageHeader } from '../components/ui'
import { faq } from '../content'
import { ko } from '../i18n/ko'

export function Faq() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={ko.faq.title} lead={ko.faq.lead} />
      <div className="card divide-y divide-line">
        {faq.map((q) => (
          <details key={q.id} id={q.id} className="px-5 py-2 sm:px-7">
            <summary className="min-h-13 content-center text-lg font-semibold">{q.question}</summary>
            <div className="space-y-2 pb-4">
              {q.answer.map((a) => (
                <p key={a}>{a}</p>
              ))}
              {q.steps && (
                <>
                  <p className="pt-2 font-semibold">{ko.faq.steps}</p>
                  <ol className="list-decimal space-y-1.5 pl-6">
                    {q.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </>
              )}
              {q.link && <MoreLink to={q.link.to}>{q.link.label}</MoreLink>}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
