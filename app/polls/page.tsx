import type { Metadata } from 'next'
import { PollsClient } from '@/components/polls-client'

export const metadata: Metadata = {
  title: 'Polls & results',
  description: 'Vote for the next game to join Lornet Games and see results from past community polls.',
}

export default function PollsPage() {
  return <PollsClient />
}
