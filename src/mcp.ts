import { createInterface } from 'node:readline'
import { audit } from './engine/index.ts'
const tools = ['audit_github_workflow','harden_github_workflow'].map((name,i) => ({
  name, description: i ? 'Return hardened YAML and manual review notes. Unknown commits are blocked, not guessed.' : 'Audit GitHub Actions YAML with 14 deterministic supply-chain rules.',
  inputSchema:{type:'object',properties:{yaml:{type:'string'},file:{type:'string'},pins:{type:'object',additionalProperties:{type:'string',pattern:'^[0-9a-fA-F]{40}$'}}},required:['yaml'],additionalProperties:false}
}))
export async function serveMcp() {
  const input = createInterface({input:process.stdin,crlfDelay:Infinity})
  for await (const line of input) {
    let id: unknown = null, result: unknown, error: {code:number;message:string} | undefined
    try {
      const msg = JSON.parse(line)
      id = msg?.id ?? null
      if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string') error = {code:-32600,message:'Invalid request'}
      else if (msg.id === undefined) continue
      else if (msg.method === 'initialize') {
        const version = msg.params?.protocolVersion
        result = {protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(version)?version:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'ghalint',version:'1.0.0'}}
      } else if (msg.method === 'ping') result = {}
      else if (msg.method === 'tools/list') result = {tools}
      else if (msg.method === 'tools/call') {
        const args = msg.params?.arguments, name = msg.params?.name
        if (!tools.some(t => t.name === name) || typeof args?.yaml !== 'string' || (args.file !== undefined && typeof args.file !== 'string')) error = {code:-32602,message:'Expected a supported tool and yaml string'}
        else try {
          const r = audit(args.yaml,args.file,{pins:args.pins})
          const text = name === tools[0].name ? JSON.stringify({file:r.file,findings:r.findings}) : r.hardened+'\n'+r.notes.map(note => '# '+note.replace(/[\r\n]/g,' ')).join('\n')
          result = {content:[{type:'text',text}]}
        } catch (e) { result = {isError:true,content:[{type:'text',text:String(e)}]} }
      } else error = {code:-32601,message:'Method not found'}
    } catch { error = {code:-32700,message:'Parse error'} }
    process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,...(error?{error}:{result})})+'\n')
  }
}
if (import.meta.main) await serveMcp()
