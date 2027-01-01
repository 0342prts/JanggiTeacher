// Node에서 ffish + rules.js 불러오기 (검증 스크립트용)
const fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..');
delete globalThis.fetch;
globalThis.Module = { wasmBinary: fs.readFileSync(root + '/lib/ffish.wasm') };
module.exports = () => new Promise((res) => {
  const M = require(root + '/lib/ffish.js');
  M.onRuntimeInitialized = () => { require(root + '/js/rules.js'); J.use(M); res(J); };
});
