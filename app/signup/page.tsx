import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth/auth-form'

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Create a Lornet Games account to save favorites and vote on upcoming games.',
}

export default function SignupPage() {
  return <AuthForm mode="signup" />
}
