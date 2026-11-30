import { describe, expect, it } from 'vitest'
import { addTag, getTagTone, MAX_TAGS, normalizeTag } from '../lib/tags'

describe('tag normalisation', () => {
  it('lowercases, trims and collapses whitespace', () => {
    expect(normalizeTag('  Work   Notes  ')).toBe('work notes')
  })

  it('rejects empty and overlong tags', () => {
    expect(normalizeTag('   ')).toBeNull()
    expect(normalizeTag('a'.repeat(31))).toBeNull()
  })

  it('deduplicates and ignores invalid additions', () => {
    expect(addTag(['work'], 'WORK')).toEqual(['work'])
    expect(addTag(['work'], '  ')).toEqual(['work'])
  })

  it('stops at the maximum number of tags', () => {
    const tags = Array.from({ length: MAX_TAGS }, (_, index) => `tag-${index}`)
    expect(addTag(tags, 'extra')).toEqual(tags)
  })

  it('returns deterministic editorial tag tones', () => {
    expect(getTagTone('design')).toEqual(getTagTone('design'))
    expect(getTagTone('design').badge).toBeTruthy()
    expect(getTagTone('design').dot).toBeTruthy()
  })
})
