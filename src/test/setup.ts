import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { Blob as NodeBlob } from 'node:buffer'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom에는 <dialog>의 여닫기가 없다.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
  this.dispatchEvent(new Event('close'))
}
// jsdom의 Blob에는 text()와 arrayBuffer()가 없다.
vi.stubGlobal('Blob', NodeBlob)
Element.prototype.scrollTo ??= () => {}
window.scrollTo = () => {}
afterEach(cleanup)
