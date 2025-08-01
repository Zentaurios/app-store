'use client'

import { useState } from 'react'
import { FloatingSidebar } from './_components/floating-sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isCollapsed, setIsCollapsed] = useState(true)

  return (
    <div className="relative min-h-screen bg-background">
      <FloatingSidebar onCollapseChange={setIsCollapsed} />
      
      <main 
        className={`transition-all duration-300 ease-in-out pt-6 min-h-screen ${
          isCollapsed ? 'ml-20' : 'ml-96'
        }`}
        style={{
          marginLeft: isCollapsed ? '5rem' : '24rem'
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          {children}
        </div>
      </main>
    </div>
  )
}
