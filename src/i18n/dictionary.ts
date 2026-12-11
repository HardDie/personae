import type { MessageKey } from './en'
import type { Message } from './format'
import type { RelationWords } from './words'

/** One UI language: every message by key, and the words of each relation type. */
export interface Dictionary {
  messages: Record<MessageKey, Message>
  relationWords: RelationWords
}
