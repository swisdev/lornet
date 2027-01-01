import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth/auth-form'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to your Lornet Games account to save favorites and vote on upcoming games.',
}

export default function LoginPage() {
  return <AuthForm mode="login" />
}
