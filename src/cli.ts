#!/usr/bin/env node
import { globSync, readFileSync, existsSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { audit, levels, type Report, type Severity } from './engine/index.ts'
import { format, formats } from './engine/format.ts'
import { serveMcp } from './mcp.ts'

export async function main(argv: string[]) {
  const [cmd,...args] = argv
  if (cmd === 'mcp') { await serveMcp(); return }
  const usage = `ghalint check <files...> [--format ${formats.join('|')}] [--fail-on low|medium|high|critical|none] [--host URL --repo owner/name]\nghalint mcp`
  if (!cmd || cmd === '--help') { console.log(usage); return }
  try {
    if (cmd !== 'check') throw new Error(usage)
    const {positionals,values} = parseArgs({args,allowPositionals:true,options:{format:{type:'string',default:'text'},'fail-on':{type:'string',default:'high'},host:{type:'string'},repo:{type:'string'}}})
    const threshold = values['fail-on']!
    if (threshold !== 'none' && !levels.includes(threshold as Severity)) throw new Error('Invalid --fail-on severity')
    const files = new Set(positionals.flatMap(p => p === '-' || existsSync(p) ? [p] : globSync(p)))
    if (!files.size) throw new Error('No workflow files matched')
    const reports: Report[] = []
    for (const file of files) {
      const yaml = readFileSync(file === '-' ? 0 : file,'utf8')
      if (!values.host) reports.push(audit(yaml,file))
      else {
        const url = new URL('/api/scan',values.host)
        if (url.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw new Error('Hosted scans require HTTPS')
        if (!process.env.GHALINT_API_KEY || !values.repo) throw new Error('Set GHALINT_API_KEY and --repo')
        const res = await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.GHALINT_API_KEY},body:JSON.stringify({yaml,file,repo:values.repo})})
        if (!res.ok) throw new Error(`Hosted scan rejected (${res.status})`)
        reports.push(await res.json() as Report)
      }
    }
    console.log(format(reports,values.format!))
    if (threshold !== 'none' && reports.some(r => r.findings.some(f => levels.indexOf(f.severity) >= levels.indexOf(threshold as Severity)))) process.exitCode = 1
  } catch (err) {
    console.error('GHALint:', (err as Error).message.replace(/[\r\n]/g,' ')); process.exitCode = 2
  }
}
if (import.meta.main) await main(process.argv.slice(2))
