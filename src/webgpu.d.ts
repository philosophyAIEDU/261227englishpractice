interface Navigator {
  /** WebGPU를 지원하는 브라우저에만 있다. 사용 가능 여부만 확인하므로 필요한 만큼만 적는다. */
  readonly gpu?: { requestAdapter(): Promise<object | null> }
}
