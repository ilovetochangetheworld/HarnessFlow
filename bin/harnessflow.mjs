#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import os from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const templatesRoot = join(repoRoot, 'templates');
const version = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')).version;

const COMMANDS = ['start-feature', 'archive-feature', 'review-batch', 'compact-context', 'self-optimize', 'context-doctor', 'workflow-metrics', 'model-route', 'test-multi-agent'];
const AGENTS = ['default', 'leader', 'planner', 'developer', 'reviewer', 'escalation', 'archive'];
const BUILTIN_CAPABILITIES = ['sdd-core', 'multi-agent', 'token-governance', 'workflow-self-optimization', 'verification-review'];

function usage() {
  console.log(`HarnessFlow ${version}

Usage:
  harnessflow install [path] [--profile codebuddy,claude,codex] [--dry-run]
  harnessflow update [path] [--dry-run]
  harnessflow doctor [path] [--json]
  harnessflow profile add <codebuddy|claude|codex> [path] [--dry-run] [--user-prompts]
  harnessflow capability list [path]
  harnessflow capability enable <id> [path] [--dry-run]
  harnessflow route [--role reviewer] [--phase initial] [--size S|M|L] [--risk low|medium|high] [--files n] [--failures n] [--json]
  harnessflow version`);
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg || !arg.startsWith('--')) {
      if (arg) out._.push(arg);
      continue;
    }
    const [key, inline] = arg.slice(2).split('=');
    if (inline !== undefined) out[key] = inline;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
    else out[key] = true;
  }
  return out;
}

function pathAndOpts(args) {
  if (args[0] && !args[0].startsWith('--')) {
    return { root: detectRoot(args[0]), opts: parseArgs(args.slice(1)) };
  }
  return { root: detectRoot('.'), opts: parseArgs(args) };
}

function detectRoot(input = '.') {
  const start = resolve(input);
  try {
    return execFileSync('git', ['-C', start, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return start;
  }
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  const entries = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stats = statSync(path);
    if (stats.isDirectory()) entries.push(...walk(path));
    else entries.push(path);
  }
  return entries;
}

function writeManaged(targetRoot, rel, content, { dryRun = false, overwrite = false } = {}) {
  const dest = join(targetRoot, rel);
  if (existsSync(dest) && !overwrite) return { rel, status: 'kept' };
  if (!dryRun) {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content);
  }
  return { rel, status: overwrite && existsSync(dest) ? 'updated' : 'created' };
}

function copyTree(src, targetRoot, targetPrefix = '', opts = {}) {
  const results = [];
  for (const file of walk(src)) {
    const rel = join(targetPrefix, relative(src, file));
    results.push(writeManaged(targetRoot, rel, readFileSync(file, 'utf8'), opts));
  }
  return results;
}

function loadConfig(root) {
  const configPath = join(root, '.context/harnessflow.config.json');
  if (!existsSync(configPath)) return {};
  try {
    return JSON.parse(readFileSync(configPath, 'utf8'));
  } catch {
    return { _invalid: true };
  }
}

function saveConfig(root, config, dryRun) {
  writeManaged(root, '.context/harnessflow.config.json', `${JSON.stringify(config, null, 2)}\n`, { dryRun, overwrite: true });
}

function marker(root, profiles, dryRun) {
  writeManaged(root, '.harnessflow-installed.json', `${JSON.stringify({
    tool: 'harnessflow',
    version,
    installedAt: new Date().toISOString(),
    profiles,
  }, null, 2)}\n`, { dryRun, overwrite: true });
}

function commandShim(name) {
  return `# /${name}\n\nLoad and follow \`.context/commands/${name}.md\`.\n`;
}

function agentShim(name) {
  return `# ${name} agent\n\nLoad and follow \`.context/agents/${name}.md\`.\n`;
}

function installCodeBuddy(root, dryRun) {
  const results = copyTree(join(templatesRoot, 'adapters/codebuddy'), root, '', { dryRun });
  for (const name of COMMANDS) results.push(writeManaged(root, `.codebuddy/commands/${name}.md`, commandShim(name), { dryRun }));
  for (const name of AGENTS) results.push(writeManaged(root, `.codebuddy/agents/${name}.md`, agentShim(name), { dryRun }));
  return results;
}

function installClaude(root, dryRun) {
  const results = copyTree(join(templatesRoot, 'adapters/claude'), root, '', { dryRun });
  for (const name of COMMANDS) results.push(writeManaged(root, `.claude/commands/harnessflow-${name}.md`, commandShim(name), { dryRun }));
  return results;
}

function installCodex(root, dryRun, userPrompts = false) {
  const results = copyTree(join(templatesRoot, 'adapters/codex'), root, '', { dryRun });
  if (!userPrompts) return results;
  const promptDir = join(os.homedir(), '.codex/prompts');
  for (const name of COMMANDS) {
    const link = join(promptDir, `harnessflow-${name}.md`);
    const target = join(root, `.context/commands/${name}.md`);
    if (dryRun) {
      results.push({ rel: link, status: 'would-link' });
      continue;
    }
    mkdirSync(promptDir, { recursive: true });
    if (existsSync(link)) rmSync(link, { force: true });
    symlinkSync(target, link);
    results.push({ rel: link, status: 'linked' });
  }
  return results;
}

function installProfile(root, profile, opts) {
  if (profile === 'codebuddy') return installCodeBuddy(root, opts.dryRun);
  if (profile === 'claude') return installClaude(root, opts.dryRun);
  if (profile === 'codex') return installCodex(root, opts.dryRun, opts.userPrompts);
  throw new Error(`Unknown profile: ${profile}`);
}

function install(root, opts) {
  const dryRun = Boolean(opts['dry-run']);
  const profiles = String(opts.profile || 'codebuddy').split(',').map((item) => item.trim()).filter(Boolean);
  const hadSummary = existsSync(join(root, '.context/summaries/current-task.summary.md'));
  const results = [
    ...copyTree(join(templatesRoot, 'root'), root, '', { dryRun }),
    ...copyTree(join(templatesRoot, 'context'), root, '.context', { dryRun }),
    ...copyTree(join(templatesRoot, 'openspec'), root, '.openspec', { dryRun }),
  ];
  if (!hadSummary) {
    results.push(writeManaged(root, '.context/summaries/current-task.summary.md', currentTaskSummary(), { dryRun, overwrite: true }));
  }
  const existing = loadConfig(root);
  const config = {
    version: 1,
    enabledCapabilities: existing.enabledCapabilities || ['sdd-core'],
    profiles,
    hooks: existing.hooks || {
      forbiddenStaticImports: [],
      sharedModulePaths: [],
      guardRules: [],
    },
  };
  saveConfig(root, config, dryRun);
  for (const profile of profiles) results.push(...installProfile(root, profile, { dryRun, userPrompts: opts['user-prompts'] }));
  marker(root, profiles, dryRun);
  printResults(results, dryRun ? 'Install dry run' : 'Install complete');
}

function currentTaskSummary() {
  return `# Current Task Summary

status: idle
branch: unknown
updatedAt: ${new Date().toISOString()}
generatedFrom: install
planHash: none

## Goal

No active task.

## Known Facts

- None.

## Changed Files

- None.

## Verification

- None.

## Risks

- None.
`;
}

function update(root, opts) {
  const dryRun = Boolean(opts['dry-run']);
  const results = [
    ...copyTree(join(templatesRoot, 'context'), root, '.context', { dryRun }),
    ...copyTree(join(templatesRoot, 'openspec'), root, '.openspec', { dryRun }),
  ];
  printResults(results, dryRun ? 'Update dry run' : 'Update complete');
}

function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

function isFresh(dateText) {
  const time = Date.parse(dateText);
  return Number.isFinite(time) && Date.now() - time < 1000 * 60 * 60 * 24 * 14;
}

function doctor(root, opts) {
  const findings = [];
  const p0 = ['.context/context-snapshot.md', '.context/rules/global.md', '.context/summaries/current-task.summary.md'];
  let p0Tokens = 0;
  for (const rel of p0) {
    const path = join(root, rel);
    if (!existsSync(path)) {
      findings.push({ level: 'error', message: `Missing P0 file: ${rel}` });
      continue;
    }
    p0Tokens += estimateTokens(readFileSync(path, 'utf8'));
  }
  if (p0Tokens > 2500) findings.push({ level: 'warn', message: `P0 token estimate is high: ${p0Tokens}` });

  const summaryPath = join(root, '.context/summaries/current-task.summary.md');
  if (existsSync(summaryPath)) {
    const summary = readFileSync(summaryPath, 'utf8');
    for (const field of ['status', 'branch', 'updatedAt', 'generatedFrom']) {
      if (!summary.includes(`${field}:`)) findings.push({ level: 'warn', message: `Summary missing metadata: ${field}` });
    }
    const match = summary.match(/updatedAt:\s*(.+)/);
    if (match && !isFresh(match[1].trim())) findings.push({ level: 'warn', message: 'Summary metadata appears stale' });
  }

  const config = loadConfig(root);
  if (config._invalid) findings.push({ level: 'error', message: 'Invalid .context/harnessflow.config.json' });
  for (const id of config.enabledCapabilities || []) {
    const builtIn = existsSync(join(templatesRoot, 'capabilities', id, 'manifest.json'));
    const local = existsSync(join(root, '.context/capabilities', id, 'manifest.json'));
    if (!builtIn && !local) findings.push({ level: 'error', message: `Enabled capability not found: ${id}` });
  }

  if (!existsSync(join(root, '.harnessflow-installed.json'))) findings.push({ level: 'warn', message: 'Install marker missing' });
  if (existsSync(join(root, '.codebuddy'))) {
    for (const name of COMMANDS) {
      const rel = `.codebuddy/commands/${name}.md`;
      if (!existsSync(join(root, rel))) findings.push({ level: 'warn', message: `Missing CodeBuddy command shim: ${rel}` });
    }
  }

  const result = { ok: !findings.some((item) => item.level === 'error'), p0Tokens, findings };
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`# HarnessFlow Doctor: ${result.ok ? 'PASS' : 'FAIL'}`);
  console.log(`P0 tokens: ${p0Tokens}`);
  if (!findings.length) console.log('No issues found.');
  for (const item of findings) console.log(`${item.level.toUpperCase()}: ${item.message}`);
  if (!result.ok) process.exitCode = 1;
}

function capabilityList(root) {
  const config = loadConfig(root);
  const enabled = new Set(config.enabledCapabilities || []);
  console.log('# Capabilities');
  for (const id of BUILTIN_CAPABILITIES) console.log(`${enabled.has(id) ? '[x]' : '[ ]'} ${id}`);
  const localRoot = join(root, '.context/capabilities');
  if (existsSync(localRoot)) {
    for (const id of readdirSync(localRoot)) {
      if (!BUILTIN_CAPABILITIES.includes(id)) console.log(`${enabled.has(id) ? '[x]' : '[ ]'} ${id} (local)`);
    }
  }
}

function capabilityEnable(root, id, opts) {
  const dryRun = Boolean(opts['dry-run']);
  const builtIn = existsSync(join(templatesRoot, 'capabilities', id, 'manifest.json'));
  const local = existsSync(join(root, '.context/capabilities', id, 'manifest.json'));
  if (!builtIn && !local) throw new Error(`Capability not found: ${id}`);
  const config = loadConfig(root);
  const enabled = new Set(config.enabledCapabilities || []);
  enabled.add(id);
  saveConfig(root, { ...config, enabledCapabilities: [...enabled] }, dryRun);
  console.log(`${dryRun ? 'Would enable' : 'Enabled'} capability: ${id}`);
}

function route(opts) {
  const role = opts.role || 'developer';
  const phase = opts.phase || 'implementation';
  const size = opts.size || 'M';
  const risk = opts.risk || 'medium';
  const files = Number(opts.files || 0);
  const failures = Number(opts.failures || 0);
  let model = 'balanced';
  let reason = 'default implementation path';
  if (role === 'context-doctor' || phase === 'metrics') {
    model = 'local-script';
    reason = 'deterministic local analysis';
  } else if (risk === 'high' || size === 'L' || files > 5 || failures >= 2) {
    model = 'premium';
    reason = 'high risk or broad change';
  } else if (role === 'reviewer' && phase === 'initial') {
    model = 'economy';
    reason = 'low-cost review screening';
  } else if (phase === 'research' || phase === 'summary') {
    model = 'economy';
    reason = 'retrieval and summarization';
  }
  const result = { model, reason, inputs: { role, phase, size, risk, files, failures } };
  if (opts.json) console.log(JSON.stringify(result, null, 2));
  else console.log(`${model}: ${reason}`);
}

function printResults(results, title) {
  const counts = results.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  console.log(`# ${title}`);
  for (const [key, count] of Object.entries(counts)) console.log(`- ${key}: ${count}`);
}

function main() {
  const raw = process.argv.slice(2);
  const [command, subcommand, maybeValue, ...rest] = raw;
  try {
    if (!command || command === 'help' || command === '--help') return usage();
    if (command === 'version') return console.log(version);
    if (command === 'install') {
      const parsed = pathAndOpts(raw.slice(1));
      return install(parsed.root, parsed.opts);
    }
    if (command === 'update') {
      const parsed = pathAndOpts(raw.slice(1));
      return update(parsed.root, parsed.opts);
    }
    if (command === 'doctor') {
      const parsed = pathAndOpts(raw.slice(1));
      return doctor(parsed.root, parsed.opts);
    }
    if (command === 'route') return route(parseArgs([subcommand, maybeValue, ...rest]));
    if (command === 'profile' && subcommand === 'add') {
      const localOpts = parseArgs(rest);
      return printResults(installProfile(detectRoot(localOpts._[0] || '.'), maybeValue, { dryRun: localOpts['dry-run'], userPrompts: localOpts['user-prompts'] }), `Profile ${maybeValue}`);
    }
    if (command === 'capability' && subcommand === 'list') return capabilityList(detectRoot(maybeValue || '.'));
    if (command === 'capability' && subcommand === 'enable') {
      const localOpts = parseArgs(rest);
      return capabilityEnable(detectRoot(localOpts._[0] || '.'), maybeValue, localOpts);
    }
    usage();
    process.exitCode = 1;
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}

main();
