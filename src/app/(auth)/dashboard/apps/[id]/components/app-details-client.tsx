'use client'

import { useState, useRef, useEffect } from 'react'
import { App } from '@/types'
import { AppHeader } from './app-header'
import { AppPreview } from './app-preview'
import { ChatInterface } from './chat-interface'
import { AppActions } from './app-actions'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  MessageSquare, 
  Eye, 
  Settings,
  Copy,
  Upload,
  Download,
  Trash2
} from 'lucide-react'

interface AppDetailsClientProps {
  app: App
  userId: string
}

export function AppDetailsClient({ app, userId }: AppDetailsClientProps) {
  const [leftPanelWidth, setLeftPanelWidth] = useState(45) // percentage
  const [isDragging, setIsDragging] = useState(false)
  const [actionsCollapsed, setActionsCollapsed] = useState(true) // Start collapsed to save space
  const [isHydrated, setIsHydrated] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    // Set hydrated flag
    setIsHydrated(true)
    
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])
  
  // Show mobile only after hydration
  const shouldShowMobile = isHydrated && isMobile
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return
      
      const containerRect = containerRef.current.getBoundingClientRect()
      const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100
      
      // Constrain between 25% and 75%
      const constrainedWidth = Math.min(Math.max(newWidth, 25), 75)
      setLeftPanelWidth(constrainedWidth)
    }
    
    const handleMouseUp = () => {
      setIsDragging(false)
    }
    
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging])
  
  const handleDragStart = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  if (shouldShowMobile) {
    // Mobile: Vertical stack layout
    return (
      <div className="space-y-6 transition-opacity duration-300 opacity-100">
        <AppHeader app={app} />
        
        <div className="flex flex-col gap-6">
          {/* Chat Interface */}
          <Card>
            <CardContent className="p-0">
              <ChatInterface app={app} userId={userId} />
            </CardContent>
          </Card>
          
          {/* Preview - FIXED HEIGHT */}
          <div 
            className="w-full"
          >
            <Card>
              <CardContent className="p-0 ">
                  <AppPreview app={app} />
              </CardContent>
            </Card>
          </div>
          
          {/* Actions */}
          <AppActions app={app} />
        </div>
      </div>
    )
  }

  // Desktop: Side-by-side layout with resizable divider (always rendered initially)
  return (
    <div className={`space-y-6 transition-opacity duration-300 ${!isHydrated ? 'opacity-75' : 'opacity-100'}`}>
      <AppHeader app={app} />
      
      <div className="flex flex-col gap-4">
        {/* Main Content Area - Chat and Preview */}
        <div 
          ref={containerRef}
          className="flex h-[70vh]" 
          style={{ cursor: isDragging ? 'col-resize' : 'default' }}
        >
          {/* Left Panel - Chat Interface */}
          <div 
            className="h-full"
            style={{ width: `${leftPanelWidth}%`, minWidth: '300px' }}
          >
            <Card className="h-full">
              <CardContent className="p-0 h-full">
                <ChatInterface app={app} userId={userId} />
              </CardContent>
            </Card>
          </div>
          
          {/* Resizable Divider */}
          <div className="group flex items-center justify-center px-1">
            <div 
              className={`w-1 h-full bg-border hover:bg-blue-500 cursor-col-resize transition-all duration-150 group-hover:w-2 ${
                isDragging ? 'bg-blue-500 w-2' : ''
              }`}
              onMouseDown={handleDragStart}
            />
          </div>
          
          {/* Right Panel - Preview Only */}
          <div 
            className="h-full"
            style={{ width: `${100 - leftPanelWidth}%`, minWidth: '400px' }}
          >
            <Card className="h-full">
              <CardContent className="p-0 h-full">
                <AppPreview app={app} />
              </CardContent>
            </Card>
          </div>
        </div>
        
        {/* Actions Panel - Collapsible */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Settings className="w-4 h-4" />
                App Actions
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActionsCollapsed(!actionsCollapsed)}
                className="text-xs"
              >
                {actionsCollapsed ? 'Show' : 'Hide'}
              </Button>
            </div>
            
            {!actionsCollapsed && (
              <div className="grid grid-cols-4 gap-4">
                {/* Quick Actions */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Quick Actions
                  </h4>
                  <div className="flex flex-col gap-2">
                    {app.demo_url && (
                      <Button 
                        asChild 
                        variant="outline" 
                        size="sm"
                        className="justify-start"
                      >
                        <a 
                          href={app.demo_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          <Eye className="w-3 h-3 mr-2" />
                          Open Demo
                        </a>
                      </Button>
                    )}
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={async () => {
                        await navigator.clipboard.writeText(app.id)
                      }}
                      className="justify-start"
                    >
                      <Copy className="w-3 h-3 mr-2" />
                      Copy ID
                    </Button>
                  </div>
                </div>

                {/* Deployment */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Deployment
                  </h4>
                  <Button 
                    size="sm"
                    className="justify-start w-full"
                    disabled={app.status !== 'completed'}
                  >
                    <Upload className="w-3 h-3 mr-2" />
                    Deploy to Vercel
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    Deploy with GitHub integration
                  </p>
                </div>

                {/* Export */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Export
                  </h4>
                  <Button 
                    variant="outline"
                    size="sm"
                    className="justify-start w-full"
                    disabled={app.status !== 'completed'}
                  >
                    <Download className="w-3 h-3 mr-2" />
                    Export as ZIP
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    Download source code
                  </p>
                </div>

                {/* Advanced */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Advanced
                  </h4>
                  <div className="space-y-2">
                    <div className="text-xs">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge 
                        variant={app.status === 'completed' ? 'default' : 'secondary'}
                        className="text-xs ml-2"
                      >
                        {app.status}
                      </Badge>
                    </div>
                    <Button 
                      variant="destructive"
                      size="sm"
                      className="justify-start w-full"
                    >
                      <Trash2 className="w-3 h-3 mr-2" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}