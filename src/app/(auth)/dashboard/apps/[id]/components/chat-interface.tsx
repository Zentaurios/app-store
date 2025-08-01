'use client'

// CACHE BUSTER v2.0 - Fixed timestamp issue
// Generated: 2025-01-20T10:30:00Z

import { useState, useRef, useEffect } from 'react'
import { App } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Send,
  Loader2,
  MessageSquare,
  Code2,
  User,
  Bot,
  Zap,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react'

interface ChatInterfaceProps {
  app: App
  userId: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
}

interface GenerationProgress {
  status: 'pending' | 'generating' | 'completed' | 'failed'
  progress: number
  stage: string
  message: string
  timestamp: number
  estimatedTimeRemaining: number
}

interface GenerationUpdate {
  type: 'progress' | 'complete' | 'error'
  progress?: GenerationProgress
  appId?: string
  demoUrl?: string
  previewUrl?: string
  error?: string
}

export function ChatInterface({ app, userId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<GenerationProgress | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentGenerationId, setCurrentGenerationId] = useState<string | null>(null)
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set())
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Safe timestamp formatter with extra validation and debugging
  const formatTimestamp = (timestamp: Date | string | number | undefined | null): string => {
    console.log('🕰️ formatTimestamp called with:', timestamp, 'Type:', typeof timestamp)
    
    try {
      if (!timestamp) {
        console.log('🕰️ No timestamp provided, returning "now"')
        return 'now'
      }
      
      let date: Date
      if (timestamp instanceof Date) {
        console.log('🕰️ Timestamp is already a Date object')
        date = timestamp
      } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
        console.log('🕰️ Converting string/number to Date:', timestamp)
        date = new Date(timestamp)
      } else {
        console.log('🕰️ Unknown timestamp type, returning "now"')
        return 'now'
      }
      
      if (isNaN(date.getTime())) {
        console.log('🕰️ Invalid date created, returning "now"')
        return 'now'
      }
      
      const result = date.toLocaleTimeString()
      console.log('🕰️ Successfully formatted timestamp:', result)
      return result
    } catch (error) {
      console.error('🕰️ Error formatting timestamp:', error, 'Input:', timestamp)
      return 'now'
    }
  }

  // Poll for generation progress
  const pollGenerationProgress = async (chatId: string) => {
    try {
      const response = await fetch(`/api/creator/v0/chat/${chatId}/progress`, {
        method: 'POST'
      })
      
      if (response.ok) {
        const update: GenerationUpdate = await response.json()
        
        if (update.type === 'progress' && update.progress) {
          setGenerationProgress(update.progress)
          
          if (update.progress.status === 'completed' || update.progress.status === 'failed') {
            setIsGenerating(false)
            setCurrentGenerationId(null)
            if (pollingIntervalRef.current) {
              clearInterval(pollingIntervalRef.current)
              pollingIntervalRef.current = null
            }
            
            if (update.progress.status === 'completed') {
              // Add completion message
              const completionMessage: ChatMessage = {
                id: `completion-${Date.now()}`,
                role: 'assistant',
                content: 'Your app has been updated successfully! The changes are now live.',
                timestamp: new Date()
              }
              setMessages(prev => [...prev, completionMessage])
            }
          }
        } else if (update.type === 'complete') {
          setIsGenerating(false)
          setCurrentGenerationId(null)
          setGenerationProgress(null)
          
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current)
            pollingIntervalRef.current = null
          }
          
          const completionMessage: ChatMessage = {
            id: `completion-${Date.now()}`,
            role: 'assistant',
            content: `Great! Your app has been updated and is ready. ${update.demoUrl ? 'You can view it in the preview panel.' : ''}`,
            timestamp: new Date()
          }
          setMessages(prev => [...prev, completionMessage])
          
        } else if (update.type === 'error') {
          setIsGenerating(false)
          setCurrentGenerationId(null)
          setGenerationProgress(null)
          
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current)
            pollingIntervalRef.current = null
          }
          
          const errorMessage: ChatMessage = {
            id: `error-${Date.now()}`,
            role: 'system',
            content: `Sorry, there was an error generating your app: ${update.error}`,
            timestamp: new Date()
          }
          setMessages(prev => [...prev, errorMessage])
        }
      }
    } catch (error) {
      console.error('Error polling generation progress:', error)
    }
  }

  // Start polling when generation begins
  const startPolling = (chatId: string) => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
    }
    
    setIsGenerating(true)
    pollingIntervalRef.current = setInterval(() => {
      pollGenerationProgress(chatId)
    }, 2000) // Poll every 2 seconds
    
    // Initial poll
    pollGenerationProgress(chatId)
  }

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [])

  // Initialize chat history
  useEffect(() => {
    const initializeChat = async () => {
      if (app.v0_chat_id && !isInitialized) {
        try {
          // Load existing chat history
          const response = await fetch(`/api/apps/${app.id}/chat`)
          if (response.ok) {
            const chatHistory = await response.json()
            console.log('📩 Chat history received from API:', chatHistory)
            console.log('📩 First message timestamp type:', typeof chatHistory[0]?.timestamp, chatHistory[0]?.timestamp)
            // ALWAYS convert string timestamps to Date objects (like Stack Overflow solution)
            const messagesWithDates = chatHistory.map((msg: any, index: number) => {
              const safeMessage = {
                id: msg.id || `msg-${index}`,
                role: msg.role || 'system',
                content: msg.content || 'Empty message',
                // Always create new Date from string (Stack Overflow fix)
                timestamp: new Date(msg.timestamp)
              }
              
              // Validate timestamp conversion
              if (isNaN(safeMessage.timestamp.getTime())) {
                console.warn('Invalid timestamp received:', msg.timestamp)
                safeMessage.timestamp = new Date()
              }
              
              return safeMessage
            })
            setMessages(messagesWithDates)
          } else {
            // Initialize with the original prompt
            const initialMessage: ChatMessage = {
              id: '1',
              role: 'user',
              content: app.generation_prompt || 'No generation prompt available',
              timestamp: new Date(app.created_at)
            }
            setMessages([initialMessage])
          }
        } catch (error) {
          console.error('Error loading chat history:', error)
          // Fallback to initial prompt
          const initialMessage: ChatMessage = {
            id: '1', 
            role: 'user',
            content: app.generation_prompt || 'No generation prompt available',
            timestamp: new Date(app.created_at)
          }
          setMessages([initialMessage])
        }
        setIsInitialized(true)
      } else if (!app.v0_chat_id && !isInitialized) {
        // No chat ID - show welcome message
        const welcomeMessage: ChatMessage = {
          id: 'welcome',
          role: 'system',
          content: "This app was created but doesn't have an active chat session. You can start a new conversation to modify or improve this app.",
          timestamp: new Date()
        }
        setMessages([welcomeMessage])
        setIsInitialized(true)
      }
    }

    initializeChat()
  }, [app, isInitialized])

  // Check if app is currently generating and start polling
  useEffect(() => {
    if (app.status === 'generating' && app.v0_chat_id && !isGenerating) {
      console.log('App is currently generating, starting polling...')
      startPolling(app.v0_chat_id)
    }
  }, [app.status, app.v0_chat_id, isGenerating])

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages])

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: newMessage.trim(),
      timestamp: new Date()
    }
    
    console.log('📄 Creating user message with timestamp:', userMessage.timestamp, typeof userMessage.timestamp)

    setMessages(prev => [...prev, userMessage])
    setNewMessage('')
    setIsLoading(true)

    try {
      const response = await fetch(`/api/apps/${app.id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          chatId: app.v0_chat_id
        })
      })

      if (response.ok) {
        const result = await response.json()
        
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: result.response || "I'm working on your request...",
          timestamp: new Date()
        }

        setMessages(prev => [...prev, assistantMessage])

        // If this starts a new generation, begin polling for updates
        if (result.generationStarted && result.chatId) {
          setCurrentGenerationId(result.generationId)
          startPolling(result.chatId)
          
          // Show initial progress
          setGenerationProgress({
            status: 'pending',
            progress: 0,
            stage: 'Initializing',
            message: 'Starting generation...',
            timestamp: Date.now(),
            estimatedTimeRemaining: 120
          })
        }
      } else {
        throw new Error('Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'system',
        content: 'Sorry, there was an error sending your message. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const getMessageIcon = (role: ChatMessage['role']) => {
    switch (role) {
      case 'user':
        return <User className="w-4 h-4" />
      case 'assistant':
        return <Bot className="w-4 h-4" />
      case 'system':
        return <Zap className="w-4 h-4" />
      default:
        return <MessageSquare className="w-4 h-4" />
    }
  }

  const getMessageBadgeColor = (role: ChatMessage['role']) => {
    switch (role) {
      case 'user':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'assistant':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'system':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const truncateMessage = (content: string, maxLength: number = 500): { text: string; isTruncated: boolean } => {
    if (content.length <= maxLength) {
      return { text: content, isTruncated: false }
    }
    return { text: content.substring(0, maxLength) + '...', isTruncated: true }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <CardHeader className="py-3 px-4">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <MessageSquare className="w-4 h-4" />
          Continue Conversation
          {app.v0_chat_id && (
            <Badge variant="outline" className="text-xs">
              v0 Connected
            </Badge>
          )}
        </CardTitle>
      </CardHeader>

      {/* Messages */}
      <CardContent className="flex-1 flex flex-col p-0 min-h-0">
        <ScrollArea className="flex-1 px-4 max-h-[60vh]" ref={scrollAreaRef}>
          <div className="space-y-3 pb-4">
            {messages
              .filter(message => message && message.id) // Safety filter
              .map((message) => {
                const { text, isTruncated } = truncateMessage(message.content)
                const isExpanded = expandedMessages.has(message.id)
                
                const toggleExpanded = () => {
                  const newExpanded = new Set(expandedMessages)
                  if (isExpanded) {
                    newExpanded.delete(message.id)
                  } else {
                    newExpanded.add(message.id)
                  }
                  setExpandedMessages(newExpanded)
                }
                
                return (
                  <div key={message.id} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={`flex items-center gap-1 text-xs ${getMessageBadgeColor(message.role)}`}>
                        {getMessageIcon(message.role)}
                        {message.role}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(message.timestamp)}
                      </span>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-3 text-sm">
                      <div className="break-words">
                        {isExpanded || !isTruncated ? message.content : text}
                      </div>
                      {isTruncated && (
                        <button
                          onClick={toggleExpanded}
                          className="text-xs text-blue-600 hover:text-blue-800 mt-2 underline"
                        >
                          {isExpanded ? 'Show less' : 'Show more'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            
            {isLoading && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="flex items-center gap-1 text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    <Bot className="w-4 h-4" />
                    assistant
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    now
                  </span>
                </div>
                <div className="bg-muted/50 rounded-lg p-3 text-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Thinking...
                </div>
              </div>
            )}
            
            {/* Generation Progress Display */}
            {generationProgress && isGenerating && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="flex items-center gap-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    generating
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatTimestamp(generationProgress.timestamp)}
                  </span>
                </div>
                <div className="bg-blue-50 dark:bg-blue-950/50 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{generationProgress.stage}</span>
                    <span className="text-muted-foreground">{generationProgress.progress}%</span>
                  </div>
                  <Progress value={generationProgress.progress} className="w-full" />
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <div className="flex-1">{generationProgress.message}</div>
                    {generationProgress.estimatedTimeRemaining > 0 && (
                      <div className="flex items-center gap-1 text-xs">
                        <Clock className="w-3 h-3" />
                        {Math.floor(generationProgress.estimatedTimeRemaining / 60)}:{(generationProgress.estimatedTimeRemaining % 60).toString().padStart(2, '0')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t bg-background/95 backdrop-blur">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={app.v0_chat_id ? 
                "Continue the conversation to modify or improve your app..." :
                "Start a conversation to modify this app..."
              }
              className="flex-1 min-h-[60px] max-h-[120px] resize-none"
              disabled={isLoading || isGenerating}
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || isLoading || isGenerating}
              size="icon"
              className="self-end"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </div>
  )
}