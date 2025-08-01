import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-server'
import { createClient } from '@/utils/supabase/server'
import { v0 } from 'v0-sdk'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
}

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/apps/[id]/chat - Get chat history
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { user } = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: appId } = await params
    const supabase = await createClient()

    // Verify user owns this app
    const { data: app } = await supabase
      .from('apps')
      .select('id, creator_id, v0_chat_id, generation_prompt, created_at')
      .eq('id', appId)
      .eq('creator_id', user.id)
      .single()

    if (!app) {
      return NextResponse.json({ error: 'App not found' }, { status: 404 })
    }

    let chatHistory: ChatMessage[] = []

    // If we have a v0 chat ID, try to get the actual chat history
    if (app.v0_chat_id && process.env.V0_API_KEY) {
      try {
        const chat = await v0.chats.getById({ chatId: app.v0_chat_id })
        
        if (chat && chat.messages) {
          chatHistory = chat.messages.map((msg: any, index: number) => ({
            id: msg.id || `msg-${index}`,
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content,
            timestamp: new Date(msg.createdAt || app.created_at)
          }))
        }
      } catch (error) {
        console.error('Error fetching v0 chat history:', error)
        // Fall back to showing the original prompt
        chatHistory = [{
          id: '1',
          role: 'user',
          content: app.generation_prompt || 'No generation prompt available',
          timestamp: new Date(app.created_at)
        }]
      }
    } else {
      // No v0 chat or API key - show original prompt
      chatHistory = [{
        id: '1',
        role: 'user',
        content: app.generation_prompt || 'No generation prompt available',
        timestamp: new Date(app.created_at)
      }]
    }

    return NextResponse.json(chatHistory.map(msg => ({
      ...msg,
      timestamp: msg.timestamp.toISOString() // Ensure consistent string format
    })))
  } catch (error) {
    console.error('Error fetching chat history:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/apps/[id]/chat - Continue conversation
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { user } = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: appId } = await params
    const body = await request.json()
    const { message, chatId } = body

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Verify user owns this app
    const { data: app } = await supabase
      .from('apps')
      .select('id, creator_id, v0_chat_id, status')
      .eq('id', appId)
      .eq('creator_id', user.id)
      .single()

    if (!app) {
      return NextResponse.json({ error: 'App not found' }, { status: 404 })
    }

    // If no V0 API key, return mock response
    if (!process.env.V0_API_KEY) {
      const mockResponse = {
        response: "I received your message: \"" + message + "\". I'm working on implementing the changes to your app.",
        generationStarted: true,
        generationId: `mock_gen_${Date.now()}`,
        chatId: app.v0_chat_id || `mock_chat_${Date.now()}`,
        isV0Connected: false
      }

      // Update app status to generating
      await supabase
        .from('apps')
        .update({ status: 'generating' })
        .eq('id', appId)

      return NextResponse.json(mockResponse)
    }

    try {
      let responseData: any = {
        response: '',
        generationStarted: false,
        generationId: null,
        chatId: app.v0_chat_id,
        isV0Connected: true
      }

      // If we have an existing chat, continue the conversation
      if (app.v0_chat_id) {
        try {
          // Send message to existing v0 chat
          const chatUpdate = await v0.chats.sendMessage({
            chatId: app.v0_chat_id,
            message: message
          })

          responseData.response = "I'm working on your request. The app will be updated with your changes."
          responseData.generationStarted = true
          responseData.generationId = chatUpdate.latestVersion?.id || `gen_${Date.now()}`

          // Update app status
          await supabase
            .from('apps')
            .update({ status: 'generating' })
            .eq('id', appId)

        } catch (chatError) {
          console.error('Error sending message to v0 chat:', chatError)
          responseData.response = "I received your message, but there was an issue connecting to the generation service. Please try again."
          responseData.isV0Connected = false
        }
      } else {
        // Create new chat if none exists
        try {
          const newChat = await v0.chats.create({
            message: `Continue working on this app with the following modification: ${message}`,
            modelConfiguration: {
              modelId: 'v0-1.5-md',
              imageGenerations: false,
              thinking: false
            }
          })

          // Update app with new chat ID
          await supabase
            .from('apps')
            .update({ 
              v0_chat_id: newChat.id,
              status: 'generating'
            })
            .eq('id', appId)

          responseData.response = "I've started working on your request. A new conversation has been created to modify your app."
          responseData.generationStarted = true
          responseData.generationId = newChat.latestVersion?.id || newChat.id
          responseData.chatId = newChat.id

        } catch (createError) {
          console.error('Error creating v0 chat:', createError)
          responseData.response = "I received your message, but there was an issue starting the generation. Please try again."
          responseData.isV0Connected = false
        }
      }

      return NextResponse.json(responseData)

    } catch (v0Error) {
      console.error('V0 integration error:', v0Error)
      
      // Fallback response
      const fallbackResponse = {
        response: "I received your message, but there was a temporary issue with the generation service. Your request has been noted.",
        generationStarted: false,
        generationId: null,
        chatId: app.v0_chat_id,
        isV0Connected: false
      }

      return NextResponse.json(fallbackResponse)
    }

  } catch (error) {
    console.error('Error continuing conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
