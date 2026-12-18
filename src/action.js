import { main } from './cli.ts'
const env = process.env
const files = env.INPUT_FILES.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
const args = ['check','--format','annotations','--fail-on',env['INPUT_FAIL-ON']]
if (env.INPUT_HOST) {
  env.GHALINT_API_KEY = env['INPUT_API-KEY']
  args.push('--host',env.INPUT_HOST,'--repo',env.GITHUB_REPOSITORY)
}
await main([...args,'--',...files])
