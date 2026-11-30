import { describe, expect, it } from 'vitest'
import {
  loginSchema,
  noteSchema,
  registerSchema,
  shareSchema,
} from '../lib/validation'

describe('form validation', () => {
  it('accepts valid credentials', () => {
    expect(
      loginSchema.safeParse({ email: 'user@example.com', password: 'secret' }).success,
    ).toBe(true)
  })

  it('rejects invalid emails', () => {
    const result = loginSchema.safeParse({ email: 'nope', password: 'secret' })
    expect(result.success).toBe(false)
  })

  it('requires matching passwords on registration', () => {
    const result = registerSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'long-enough',
      password_confirmation: 'different',
    })
    expect(result.success).toBe(false)
  })

  it('enforces the note title and tag limits', () => {
    expect(noteSchema.safeParse({ title: '   ', tags: [] }).success).toBe(false)
    expect(
      noteSchema.safeParse({ title: 'Valid', tags: Array(31).fill('tag') }).success,
    ).toBe(false)
    expect(noteSchema.safeParse({ title: 'Valid', tags: ['work'] }).success).toBe(true)
  })

  it('rejects invalid share recipients', () => {
    expect(shareSchema.safeParse({ email: 'not-an-email' }).success).toBe(false)
    expect(shareSchema.safeParse({ email: 'friend@example.com' }).success).toBe(true)
  })
})
