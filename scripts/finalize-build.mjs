import * as fs from 'node:fs';
import * as path from 'node:path';

const distDir = path.resolve('dist');
const cjsDir = path.join(distDir, 'cjs');
const esmDir = path.join(distDir, 'esm');

fs.mkdirSync(cjsDir, { recursive: true });
fs.mkdirSync(esmDir, { recursive: true });

fs.writeFileSync(path.join(cjsDir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2) + '\n', 'utf-8');
fs.writeFileSync(path.join(esmDir, 'package.json'), JSON.stringify({ type: 'module' }, null, 2) + '\n', 'utf-8');

function resolveEsmSpecifier(fromFile, specifier) {
    if (!specifier.startsWith('.')) {
        return specifier;
    }
    if (/\.(?:[cm]?js|json)$/.test(specifier)) {
        return specifier;
    }
    const baseDir = path.dirname(fromFile);
    if (fs.existsSync(path.resolve(baseDir, `${specifier}.js`))) {
        return `${specifier}.js`;
    }
    if (fs.existsSync(path.resolve(baseDir, specifier, 'index.js'))) {
        return `${specifier}/index.js`;
    }
    return specifier;
}

function rewriteEsmDir(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            rewriteEsmDir(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            const content = fs.readFileSync(fullPath, 'utf-8');
            const rewritten = content
                .replace(/(from\s+['"])(\.[^'"]+)(['"])/g, (_, pre, spec, post) => `${pre}${resolveEsmSpecifier(fullPath, spec)}${post}`)
                .replace(/(import\s+['"])(\.[^'"]+)(['"])/g, (_, pre, spec, post) => `${pre}${resolveEsmSpecifier(fullPath, spec)}${post}`)
                .replace(/(import\(\s*['"])(\.[^'"]+)(['"]\s*\))/g, (_, pre, spec, post) => `${pre}${resolveEsmSpecifier(fullPath, spec)}${post}`);
            if (rewritten !== content) {
                fs.writeFileSync(fullPath, rewritten, 'utf-8');
            }
        }
    }
}

rewriteEsmDir(esmDir);
