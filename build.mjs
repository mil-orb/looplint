import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { example } from './src/example.mjs';

const read = name => readFileSync('src/' + name, 'utf8').replaceAll('\r\n', '\n');
const script = read('gif.mjs').replaceAll('export ', '') + '\n' +
  read('app.js').replace('EXAMPLE_BYTES', example().toString('base64'));
const hash = createHash('sha256').update(script).digest('base64');
const license = readFileSync('LICENSE', 'utf8').replaceAll('\r\n','\n');
const html = read('index.html').replace('SCRIPT_HASH', hash).replace('APP_CODE', () => script)
  + '<!--\n' + license + '-->\n';
mkdirSync('dist', {recursive:true});
writeFileSync('dist/looplint.html', html);
console.log(createHash('sha256').update(html).digest('hex') + '  looplint.html');
