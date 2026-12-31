import { createSettings } from 'bro-ai-assistant'
import { onSessionEnd } from './sessionEnd'

/** One for all Sites, so that the User connects a provider once. Logout deletes every name with this prefix. */
export const settings = createSettings({ prefix: 'bro_' })
onSessionEnd(() => settings.reset())
