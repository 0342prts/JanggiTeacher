/* AI 엔진은 보안 헤더(COOP/COEP)가 붙은 주소에서만 켜진다. 실행 파일(serve.py)은 헤더를 직접 붙이고,
 * 헤더를 못 붙이는 웹 호스팅에서는 서비스 워커(sw.js)가 대신 붙인다. */
if (!self.crossOriginIsolated && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').then(async () => {
    await navigator.serviceWorker.ready;
    if (!sessionStorage.getItem('iso')) { sessionStorage.setItem('iso', '1'); location.reload(); }
  }).catch(() => {});
}
