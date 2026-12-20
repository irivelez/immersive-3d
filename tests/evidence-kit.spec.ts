import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const kit = 'docs/production/'
type Source = [title: string, what: string, url: string]
type EvidenceRecord = { id: string, refs: string[], basis: string, limit: string, invented: string, allowed: string[] }
const facts = JSON.parse(readFileSync(kit + 'reference/Evidence.json', 'utf8')) as {
  sources: { [id: string]: Source }
  records: EvidenceRecord[]
}

test('every evidence record cites listed sources and says where the evidence stops', () => {
  for (const [id, source] of Object.entries(facts.sources)) {
    expect(source, id).toHaveLength(3)
    expect(new URL(source[2]).protocol, id).toBe('https:')
  }
  const ids = facts.records.map(record => record.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const id of ['collection', 'serapeum', 'pharos', 'hall', 'analogues']) expect(ids).toContain(id)
  for (const record of facts.records) {
    for (const ref of record.refs) expect(facts.sources[ref], `${record.id} cites ${ref}`).toBeDefined()
    for (const field of ['basis', 'limit', 'invented'] as const) expect(record[field].length, `${record.id}.${field}`).toBeGreaterThan(20)
  }
})

test('the evidence kit matches its checksums', () => {
  for (const line of readFileSync(kit + 'SHA256SUMS', 'utf8').trim().split('\n')) {
    const name = line.slice(66)
    expect(createHash('sha256').update(readFileSync(kit + name)).digest('hex'), name).toBe(line.slice(0, 64))
  }
})
