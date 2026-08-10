#!/usr/bin/env node
/**
 * FRBacktest diagnostics scanner.
 *
 * Runs the cheap-but-important checks (lint, typecheck, dependency audit,
 * codebase markers) and writes diagnostics-report.json next to package.json.
 * The report is meant to be pasted into the chat so the assistant can scan
 * the code and apply fixes immediately.
 *
 * Never prints or writes secret values — env checks are boolean only.
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const report = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  checks: [],
}

function addCheck(name, status, detail) {
  report.checks.push({ name, status, detail })
  console.log(`[${status.toUpperCase()}] ${name}: ${detail}`)
}

function run(cmd, opts = {}) {
  try {
    const out = execSync(cmd, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120000,
      windowsHide: true,
      ...opts,
    })
    return { ok: true, stdout: out, stderr: '' }
  } catch (err) {
    return {
      ok: false,
      stdout: String(err.stdout ?? ''),
      stderr: String(err.stderr ?? ''),
      message: String(err.message ?? err).slice(0, 400),
    }
  }
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, files)
    else if (/\.(ts|tsx|js|jsx|mjs|css)$/.test(name)) files.push(p)
  }
  return files
}

// --- 1. Files present -----------------------------------------------------
const required = ['package.json', 'vite.config.ts', 'index.html', 'tsconfig.json', '.env.example']
const missing = required.filter((f) => !existsSync(join(ROOT, f)))
addCheck('project files', missing.length === 0 ? 'ok' : 'error',
  missing.length === 0 ? 'all present' : `missing: ${missing.join(', ')}`)

// --- 2. Environment (booleans only) ---------------------------------------
const envFile = existsSync(join(ROOT, '.env.local'))
let envOk = { url: false, anonKey: false }
if (envFile) {
  const raw = readFileSync(join(ROOT, '.env.local'), 'utf8')
  envOk.url = /^\s*VITE_SUPABASE_URL\s*=\s*\S+/m.test(raw)
  envOk.anonKey = /^\s*VITE_SUPABASE_ANON_KEY\s*=\s*\S+/m.test(raw)
}
addCheck('env config', envFile && envOk.url && envOk.anonKey ? 'ok' : 'warn',
  envFile
    ? `url=${envOk.url}, anonKey=${envOk.anonKey} (values never shown)`
    : '.env.local missing — app will show the setup screen')

// --- 3. Lint ----------------------------------------------------------------
const lint = run('npm run lint')
addCheck('lint (oxlint)', lint.ok ? 'ok' : 'error',
  lint.ok ? 'no issues' : (lint.stdout || lint.stderr).trim().split('\n').pop().slice(0, 300))

// --- 4. Typecheck ----------------------------------------------------------
const tsc = run('npx tsc -p tsconfig.app.json --noEmit')
addCheck('typecheck', tsc.ok ? 'ok' : 'error',
  tsc.ok ? 'no type errors' : (tsc.stderr || tsc.stdout).trim().split('\n').filter(Boolean).slice(0, 3).join(' | ').slice(0, 300))

// --- 5. Dependency audit ----------------------------------------------------
const audit = run('npm audit --json', { env: { ...process.env, NO_COLOR: '1' } })
let vulns = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, advisories: [] }
if (audit.ok || audit.stdout) {
  try {
    const parsed = JSON.parse(audit.stdout)
    const v = parsed.metadata?.vulnerabilities ?? {}
    vulns = { info: v.info ?? 0, low: v.low ?? 0, moderate: v.moderate ?? 0, high: v.high ?? 0, critical: v.critical ?? 0 }
    for (const [name, adv] of Object.entries(parsed.vulnerabilities ?? {})) {
      vulns.advisories.push({ name, severity: adv.severity, fixAvailable: adv.fixAvailable !== false })
    }
  } catch {
    vulns.info = -1
  }
}
const totalVulns = vulns.info + vulns.low + vulns.moderate + vulns.high + vulns.critical
addCheck('npm audit', totalVulns === 0 ? 'ok' : totalVulns === -1 ? 'warn' : 'error',
  totalVulns === 0 ? '0 vulnerabilities' : `${totalVulns} vulnerability(ies) (${vulns.high} high)`)

// --- 6. Codebase markers ----------------------------------------------------
const markers = { todo: 0, fixme: 0, consoleLog: 0, dangerouslySetInnerHTML: 0, evalCalls: 0, newFunction: 0, hardcodedSecrets: [] }
const srcDir = join(ROOT, 'src')
if (existsSync(srcDir)) {
  const files = walk(srcDir)
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const rel = file.slice(ROOT.length + 1)
    const count = (re) => (text.match(re) ?? []).length
    markers.todo += count(/\bTODO\b/g)
    markers.fixme += count(/\bFIXME\b/g)
    markers.consoleLog += count(/console\.(log|debug)\(/g)
    markers.dangerouslySetInnerHTML += count(/dangerouslySetInnerHTML/g)
    markers.evalCalls += count(/\beval\s*\(/g)
    markers.newFunction += count(/new\s+Function\s*\(/g)
    const secretRe = /(api[_-]?key|secret|password|service[_-]?role|private[_-]?key)\s*[:=]\s*["'][^"']{8,}["']/gi
    for (const m of text.match(secretRe) ?? []) markers.hardcodedSecrets.push(`${rel}: ${m.split('=')[0]}`)
  }
}
addCheck('codebase markers',
  markers.dangerouslySetInnerHTML === 0 && markers.evalCalls === 0 && markers.hardcodedSecrets.length === 0 ? 'ok' : 'warn',
  `TODO=${markers.todo}, FIXME=${markers.fixme}, console.log=${markers.consoleLog}, dangerouslySetInnerHTML=${markers.dangerouslySetInnerHTML}, eval=${markers.evalCalls}, new Function=${markers.newFunction}, suspicious literals=${markers.hardcodedSecrets.length}`)

// --- Write report ------------------------------------------------------------
report.lint = { ok: lint.ok, output: lint.stdout || lint.stderr }
report.typecheck = { ok: tsc.ok, output: tsc.stderr || tsc.stdout }
report.audit = vulns
report.markers = markers
report.env = { envFilePresent: envFile, ...envOk }
report.files = { missing }

const out = join(ROOT, 'diagnostics-report.json')
writeFileSync(out, JSON.stringify(report, null, 2))
console.log(`\nReport written to ${out}`)
console.log('Paste diagnostics-report.json (or this output) into the chat for an instant scan & fix.')
