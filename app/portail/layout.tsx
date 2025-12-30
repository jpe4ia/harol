import { Suspense } from 'react'

export default function PortailLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#C5A052] border-t-transparent rounded-full animate-spin" />
          <p className="text-white/50">Chargement...</p>
        </div>
      </div>
    }>
      {children}
    </Suspense>
  )
}






