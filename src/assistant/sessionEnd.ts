let reset: (() => void) | null = null

/** Called by the assistant when it is loaded. */
export const onSessionEnd = (callback: () => void) => { reset = callback }

/** The assistant holds its key also in memory, where deleting the browser data does not reach. */
export const endAssistantSession = () => reset?.()
