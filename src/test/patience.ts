import { configure } from '@testing-library/react'
import { vi } from 'vitest'

// On a busy computer the real screens can need more than the default second to appear.
configure({ asyncUtilTimeout: 5_000 })
vi.setConfig({ testTimeout: 20_000 })
