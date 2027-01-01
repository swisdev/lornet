import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (code) {
    try {
      const supabase = await createClient()
      await supabase.auth.exchangeCodeForSession(code)
    } catch {
      // Fall through to the login page if the exchange cannot be completed.
    }
  }
  return NextResponse.redirect(new URL('/login', request.url))
}
