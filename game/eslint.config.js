import globals from 'globals';
export default [{
  files: ['src/**/*.js'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.browser } },
  rules: { 'no-undef': 'error', 'no-unused-vars': 'off', 'no-redeclare': ['error', { builtinGlobals: false }], 'no-import-assign': 'error' }
}, {
  files: ['src/draw/entities.js', 'src/draw/revive.js'],
  rules: { 'no-redeclare': 'off' }
}];
// 옛 버전에서 옮겨 온 그리기 코드는 한 함수 안에서 var 를 다시 쓰는 곳이 있어 허용
