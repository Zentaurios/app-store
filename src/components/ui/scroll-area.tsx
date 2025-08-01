"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// Simple ScrollArea implementation without Radix UI dependency
const ScrollArea = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "relative overflow-auto",
      // Custom scrollbar styles
      "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border",
      "hover:scrollbar-thumb-muted-foreground/30",
      className
    )}
    {...props}
  >
    {children}
  </div>
))
ScrollArea.displayName = "ScrollArea"

export { ScrollArea }