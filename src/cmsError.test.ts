import { describe, expect, it } from 'vitest'
import { toCmsError } from './cmsError'

describe('GitHub failure translation', () => {
  it.each([
    ['exhausted quota', { status: 403, response: { headers: { 'x-ratelimit-remaining': '0' } } }, 'rate-limited'],
    ['secondary rate limit', { status: 403, message: 'You have exceeded a secondary rate limit' }, 'rate-limited'],
    ['GraphQL rate limit', { errors: [{ type: 'RATE_LIMITED' }] }, 'rate-limited'],
    ['GraphQL secondary limit sent with HTTP 200', { errors: [{}], headers: { 'retry-after': '60' } }, 'rate-limited'],
    ['missing permission', { status: 403, response: { headers: { 'x-ratelimit-remaining': '10' } } }, 'forbidden'],
    ['missing GraphQL repository', { errors: [{ type: 'NOT_FOUND' }] }, 'not-found'],
    ['concurrent file creation', { status: 422 }, 'conflict'],
    ['network failure', { status: 500 }, 'unavailable'],
    ['unexpected value', 'boom', 'unknown'],
  ])('reports %s', (_scenario, error, code) => {
    expect(toCmsError(error).code).toBe(code)
  })
})
