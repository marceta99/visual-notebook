/** A board key is `project` or `project/feature`: lowercase letters, digits and dashes only. */
export const BOARD_KEY = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/

export function parseBoardKey(key: string): { project: string; feature?: string } | null {
  if (!BOARD_KEY.test(key)) return null
  const [project, feature] = key.split('/')
  return { project, feature }
}

/** Shape-id-safe form of a key (shape ids cannot hold a slash). */
export const keyToId = (key: string) => key.replace('/', '__')
