import { Suspense } from 'react'
import { HomeClient } from '@/components/home-client'
import { Skeleton } from '@/components/ui/skeleton'

function HomeFallback() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-36 rounded-md bg-[#1b2537]" />
      <Skeleton className="mt-5 h-16 w-2/3 rounded-xl bg-[#1b2537]" />
      <Skeleton className="mt-3 h-16 w-1/2 rounded-xl bg-[#1b2537]" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="aspect-[16/10] w-full rounded-2xl bg-[#1b2537]" />
        ))}
      </div>
    </main>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeClient />
    </Suspense>
  )
}
