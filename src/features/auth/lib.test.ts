import { describe, expect, it } from 'vitest'
import { initialsOf, passwordStrength } from './lib'

describe('initialsOf', () => {
  it('takes the first and last words', () => {
    expect(initialsOf('System Administrator')).toBe('SA')
    expect(initialsOf('aadel obaid mobarak al ali')).toBe('AA')
    expect(initialsOf('Mariam')).toBe('M')
  })

  it('skips the Arabic definite article', () => {
    expect(initialsOf('مدير النظام')).toBe('من')
    expect(initialsOf('عادل العلي')).toBe('عع')
  })

  it('falls back for empty names', () => {
    expect(initialsOf('   ')).toBe('?')
  })
})

describe('passwordStrength', () => {
  it('scores length and variety', () => {
    expect(passwordStrength('')).toBe(0)
    expect(passwordStrength('abc')).toBe(1)
    expect(passwordStrength('abcdefgh')).toBe(1)
    expect(passwordStrength('abcdefg1')).toBe(2)
    expect(passwordStrength('Abcdefg1')).toBe(3)
    expect(passwordStrength('Abcdefg1!xyz')).toBe(4)
  })
})
