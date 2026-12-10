import { describe, expect, it } from 'vitest'
import { hashPassword, sha256Hex } from './sha256'

describe('sha256Hex', () => {
  it('matches the standard test vectors', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  // Reference digests from Node's crypto (padding edges, several blocks, UTF-8).
  it.each([
    ['a'.repeat(55), '9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318'],
    ['a'.repeat(56), 'b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a'],
    ['x'.repeat(1000), '44f8354494a5ba03ba1792a8d3e9c534c47a9181980fde7a3f44b06ef2ae7c7f'],
    ['كلمة المرور ١٢٣', '9ac9c377894b437757e94e8b97c5faef020b1479ef4e5dc56bdd4e51c241267d'],
    ['🔐', '2b402c90e9b15d9c3ef65c432c4111108f54ee544cda5424db46f6ac974928e4'],
  ])('hashes %#', (input, digest) => {
    expect(sha256Hex(input)).toBe(digest)
  })

  it('salts password hashes', () => {
    expect(hashPassword('Admin@2026', '9f2c7a1e4b8d4c6aa1d3e5f7b9c0d2e4')).toBe(
      '5b792028f1a400ba3556cc05b96655c4e8705fac9fb025e069d05e3201da3800',
    )
    expect(hashPassword('Admin@2026', 'other')).not.toBe(hashPassword('Admin@2026', 'salt'))
  })
})
