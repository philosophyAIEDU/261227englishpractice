import { LinkButton, PageHeader } from '../components/ui'
import { ko } from '../i18n/ko'

export function NotFound() {
  return (
    <div className="py-10 text-center">
      <PageHeader title={ko.notFound.title} />
      <p className="mb-6">{ko.notFound.desc}</p>
      <LinkButton to="/">{ko.notFound.cta}</LinkButton>
    </div>
  )
}
