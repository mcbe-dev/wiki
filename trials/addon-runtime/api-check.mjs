import { mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// These are the stable releases compared in this experiment, in semantic version order.
export const versions = [...Array.from({ length: 20 }, (_, i) => '1.' + i + '.0'),
  ...Array.from({ length: 13 }, (_, i) => '2.' + i + '.0')];
const alias = v => 'v' + v.replaceAll('.', '_');
export function packagePlan() {
  return {
    private: true,
    name: 'mcbe-api-comparison',
    version: '1.0.0',
    dependencies: {
      '@minecraft/common': '1.3.0',
      '@minecraft/vanilla-data': '1.26.70',
      ...Object.fromEntries(versions.map(v => [alias(v), 'npm:@minecraft/server@' + v]))
    }
  };
}

export function inputFiles(path) {
  const root = resolve(path);
  const collect = file => {
    const stats = statSync(file);
    if (!stats.isDirectory()) return stats.isFile() && /\.(?:js|mjs|ts|mts)$/i.test(file) ? [file] : [];
    return readdirSync(file, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry =>
      entry.isSymbolicLink() || ['.git', 'node_modules'].includes(entry.name) ? [] : collect(join(file, entry.name)));
  };
  const files = collect(root);
  if (!files.some(file => !/\.d\.(?:m)?ts$/i.test(file))) throw Error('No JS or TS source files in ' + root);
  return files;
}

export function intervals(rows) {
  const result = [];
  let group;
  for (const { version, ok } of rows) {
    if (!ok) { group = undefined; continue; }
    if (!group || group[0].split('.')[0] !== version.split('.')[0]) {
      group = [version, version];
      result.push(group);
    }
    group[1] = version;
  }
  return result;
}

function declaration(cache, name, expected, version) {
  const dir = join(resolve(cache), 'node_modules', name);
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (pkg.name !== expected || pkg.version !== version) throw Error('Unexpected ' + name + ' in the type cache');
  return realpathSync(join(dir, pkg.types ?? pkg.typings ?? 'index.d.ts'));
}

// The TS compiler reads source files only. Do not load the add-on or its build configuration.
export function inspect(ts, cache, files) {
  const shared = Object.fromEntries(Object.entries(packagePlan().dependencies)
    .filter(([name]) => name.startsWith('@minecraft/'))
    .map(([name, version]) => [name, [declaration(cache, name, name, version)]]));
  const common = {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true, allowJs: true, checkJs: true, strict: true, types: [], skipLibCheck: true
  };
  return versions.map(version => {
    const entry = declaration(cache, alias(version), '@minecraft/server', version);
    const options = { ...common, paths: { ...shared, '@minecraft/server': [entry] } };
    const program = ts.createProgram(files, options);
    if (!program.getSourceFile(entry)) throw Error('No resolved @minecraft/server import in the input');
    const errors = ts.getPreEmitDiagnostics(program).filter(d => d.category === ts.DiagnosticCategory.Error);
    const diagnostics = errors.map(d => ({
      file: d.file && relative(process.cwd(), d.file.fileName).replaceAll('\\', '/'),
      line: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : undefined,
      code: d.code, message: ts.flattenDiagnosticMessageText(d.messageText, ' ')
    }));
    return { version, ok: !errors.length, diagnostics };
  });
}

async function main(args) {
  const [cache, input, mode] = args;
  if (!cache || !input || args.length > 3 || (mode !== undefined && (mode !== '--json' || cache === '--init'))) {
    throw Error('Usage: api-check.mjs --init NEW_DIR | CACHE SOURCE [--json]');
  }
  if (cache === '--init') {
    mkdirSync(input);
    writeFileSync(join(input, 'package.json'), JSON.stringify(packagePlan(), null, 2) + '\n', { flag: 'wx' });
    return;
  }
  const ts = (await import('typescript')).default;
  const files = inputFiles(input);
  const rows = inspect(ts, cache, files);
  const ranges = intervals(rows);
  if (mode === '--json') console.log(JSON.stringify({ compiler: ts.version, files: files.length, ranges, rows }, null, 2));
  else {
    console.log('TypeScript', ts.version, '| source files', files.length);
    for (const { version, ok, diagnostics } of rows) {
      const d = diagnostics[0];
      console.log(version, ok ? 'PASS' : 'FAIL (' + diagnostics.length + ') ' +
        (d.file ?? '') + ':' + (d.line ?? '') + ' TS' + d.code + ' ' + d.message);
    }
    console.log('Type-check ranges', ranges.map(([a, b]) => a === b ? a : a + '–' + b).join(', ') || 'none');
    console.log('Only the pinned declarations were checked. Test loading and behavior separately.');
  }
  if (!ranges.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 2; });
}
