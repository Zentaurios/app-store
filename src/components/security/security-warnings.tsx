'use client'

import { useState } from 'react'
import { AlertTriangle, X, Shield, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

interface SecurityWarningsProps {
  warnings: string[]
  onDismiss?: (index: number) => void
  onDismissAll?: () => void
}

export function SecurityWarnings({ warnings, onDismiss, onDismissAll }: SecurityWarningsProps) {
  const [dismissed, setDismissed] = useState<number[]>([])

  if (!warnings.length || dismissed.length === warnings.length) {
    return null
  }

  const activeWarnings = warnings.filter((_, index) => !dismissed.includes(index))

  const handleDismiss = (index: number) => {
    setDismissed(prev => [...prev, index])
    onDismiss?.(index)
  }

  const handleDismissAll = () => {
    setDismissed(warnings.map((_, index) => index))
    onDismissAll?.()
  }

  return (
    <div className="space-y-2">
      {activeWarnings.map((warning, displayIndex) => {
        const originalIndex = warnings.findIndex(w => w === warning && !dismissed.includes(warnings.indexOf(w)))
        
        return (
          <Alert key={originalIndex} className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-yellow-800 dark:text-yellow-200">{warning}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDismiss(originalIndex)}
                className="h-auto p-1 text-yellow-600 hover:text-yellow-800"
              >
                <X className="h-3 w-3" />
              </Button>
            </AlertDescription>
          </Alert>
        )
      })}
      
      {activeWarnings.length > 1 && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleDismissAll}
          className="w-full text-yellow-700 border-yellow-300 hover:bg-yellow-50"
        >
          Dismiss All Warnings
        </Button>
      )}
    </div>
  )
}