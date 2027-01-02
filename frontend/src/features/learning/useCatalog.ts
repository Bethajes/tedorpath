import { getJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'

import type { Catalog } from './types'

export const useCatalog = () => useAsyncData(() => getJson<Catalog>('/api/learning/catalog'), [], describeError)
