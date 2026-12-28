import { Component, type ReactNode } from 'react'
import { Route, Routes } from 'react-router'
import { ConnectionProvider } from './ai/connection'
import { Layout } from './components/Layout'
import { Button } from './components/ui'
import { ko } from './i18n/ko'
import { Cost } from './pages/Cost'
import { Faq } from './pages/Faq'
import { Guide } from './pages/Guide'
import { Home } from './pages/Home'
import { How } from './pages/How'
import { Lab } from './pages/Lab'
import { Licenses } from './pages/Licenses'
import { NotFound } from './pages/NotFound'
import { Again } from './pages/practice/Again'
import { FeedbackPage } from './pages/practice/Feedback'
import { Listen } from './pages/practice/Listen'
import { Make } from './pages/practice/Make'
import { PracticeHub } from './pages/practice/PracticeHub'
import { Shadow } from './pages/practice/Shadow'
import { Talk } from './pages/practice/Talk'
import { Cards } from './pages/records/Cards'
import { Compare } from './pages/records/Compare'
import { DataPage } from './pages/records/DataPage'
import { Overview } from './pages/records/Overview'
import { RecordsLayout } from './pages/records/RecordsLayout'
import { Episode, Series } from './pages/Series'
import { Setup } from './pages/Setup'
import { StudyTip, StudyTips } from './pages/StudyTips'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl">{ko.crash.title}</h1>
        <p className="mt-3 mb-6">{ko.crash.desc}</p>
        <Button onClick={() => window.location.reload()}>{ko.crash.cta}</Button>
      </div>
    )
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <ConnectionProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="guide" element={<Guide />} />
            <Route path="how" element={<How />} />
            <Route path="setup" element={<Setup />} />
            <Route path="practice">
              <Route index element={<PracticeHub />} />
              <Route path="listen" element={<Listen />} />
              <Route path="shadow" element={<Shadow />} />
              <Route path="make" element={<Make />} />
              <Route path="talk" element={<Talk />} />
              <Route path="feedback" element={<FeedbackPage />} />
              <Route path="again" element={<Again />} />
            </Route>
            <Route path="records" element={<RecordsLayout />}>
              <Route index element={<Overview />} />
              <Route path="cards" element={<Cards />} />
              <Route path="compare" element={<Compare />} />
              <Route path="data" element={<DataPage />} />
            </Route>
            <Route path="tips" element={<StudyTips />} />
            <Route path="tips/:slug" element={<StudyTip />} />
            <Route path="series" element={<Series />} />
            <Route path="series/:episode" element={<Episode />} />
            <Route path="faq" element={<Faq />} />
            <Route path="cost" element={<Cost />} />
            <Route path="licenses" element={<Licenses />} />
            <Route path="lab" element={<Lab />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ConnectionProvider>
    </ErrorBoundary>
  )
}
