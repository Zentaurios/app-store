'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { 
  MessageSquare, 
  Send, 
  Eye, 
  Code, 
  ExternalLink,
  Maximize2,
  Minimize2,
  RefreshCw,
  Download,
  Share2,
  Settings,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  User,
  Bot
} from 'lucide-react';
import type { Platform, GeneratedApp, CategorySelection } from '../_types/create-app-types';

interface PreviewWithChatProps {
  generatedApp: GeneratedApp | null;
  selectedPlatforms: Platform[];
  categorySelection: CategorySelection;
  onEditRequest: (prompt: string) => Promise<void>;
  onDeployRequest: () => void;
  isGenerating?: boolean;
  originalPrompt?: string; // Add this to receive the original user prompt
}

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isCollapsed?: boolean;
  isExpandable?: boolean;
}

const PLATFORM_NAMES = {
  'base-app': 'Base App',
  'farcaster': 'Farcaster',
  'telegram': 'Telegram',
  'pwa': 'PWA'
};

export function PreviewWithChat({
  generatedApp,
  selectedPlatforms,
  categorySelection,
  onEditRequest,
  onDeployRequest,
  isGenerating = false,
  originalPrompt = ''
}: PreviewWithChatProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>(selectedPlatforms[0]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set());
  
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Initialize chat messages with original prompt and completion response
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const messages: ChatMessage[] = [];
    
    // Add original user prompt if available
    if (originalPrompt.trim()) {
      messages.push({
        id: 'original-prompt',
        type: 'user',
        content: originalPrompt.trim(),
        timestamp: new Date(Date.now() - 60000), // 1 minute ago
        isExpandable: originalPrompt.length > 100,
        isCollapsed: originalPrompt.length > 100
      });
    }
    
    // Add V0's completion response
    messages.push({
      id: 'completion-response',
      type: 'assistant',
      content: `🎉 Your ${categorySelection.category?.name.toLowerCase() || 'app'} has been generated successfully!

I've created a ${selectedPlatforms.map(p => PLATFORM_NAMES[p]).join(' and ')} version of your app. Here's what you can do now:

• **Preview**: View your app using the preview link above
• **Modify**: Ask me to change colors, add features, or adjust the layout
• **Deploy**: Deploy your app when you're ready

What would you like to change or add to your app?`,
      timestamp: new Date(),
      isExpandable: false
    });
    
    return messages;
  });

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [currentMessage]);

  const toggleMessageExpansion = (messageId: string) => {
    setExpandedMessages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(messageId)) {
        newSet.delete(messageId);
      } else {
        newSet.add(messageId);
      }
      return newSet;
    });
  };

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || isSendingMessage) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: currentMessage.trim(),
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMessage]);
    const messageText = currentMessage.trim();
    setCurrentMessage('');
    setIsSendingMessage(true);

    try {
      await onEditRequest(messageText);
      
      // Add a success message
      const successMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        type: 'assistant',
        content: '✅ I\'ve updated your app based on your request! The changes should be reflected in the preview. \n\nIs there anything else you\'d like me to modify?',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, successMessage]);
    } catch (error) {
      // Add error message
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        type: 'assistant',
        content: '❌ Sorry, I couldn\'t process that request. Please try again or be more specific about what you\'d like to change.\n\nFor example:\n• "Make the header blue"\n• "Add a contact form"\n• "Change the font to something more modern"',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const renderMessageContent = (message: ChatMessage) => {
    const isExpanded = expandedMessages.has(message.id);
    const shouldClamp = message.isCollapsed && !isExpanded;
    
    if (shouldClamp) {
      const truncatedContent = message.content.length > 100 
        ? message.content.substring(0, 100) + '...'
        : message.content;
      
      return (
        <div>
          <p className="whitespace-pre-wrap">{truncatedContent}</p>
          {message.isExpandable && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleMessageExpansion(message.id)}
              className="mt-2 h-6 px-2 text-xs opacity-70 hover:opacity-100"
            >
              <ChevronDown className="w-3 h-3 mr-1" />
              Show more
            </Button>
          )}
        </div>
      );
    }

    return (
      <div>
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.isExpandable && isExpanded && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleMessageExpansion(message.id)}
            className="mt-2 h-6 px-2 text-xs opacity-70 hover:opacity-100"
          >
            <ChevronUp className="w-3 h-3 mr-1" />
            Show less
          </Button>
        )}
      </div>
    );
  };

  if (!generatedApp) {
    return (
      <div className="h-96 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Chat will appear here</p>
          <p className="text-sm text-gray-400 mt-2">Generate your app to start chatting with v0</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with app info and actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0052FF]" />
            Chat with v0
          </h3>
          <Badge className="bg-green-100 text-green-800 border-green-200">
            {generatedApp.status === 'completed' ? 'Ready' : 'Generating...'}
          </Badge>
        </div>
        
        <div className="flex items-center gap-2">
          {generatedApp.demoUrl && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open(generatedApp.demoUrl, '_blank')}
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview App
            </Button>
          )}
          <Button 
            onClick={onDeployRequest}
            className="bg-green-600 hover:bg-green-700"
            size="sm"
          >
            Deploy App
          </Button>
        </div>
      </div>

      {/* Main Chat Interface */}
      <Card className="min-h-[600px] flex flex-col">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                {selectedPlatforms.map(platform => (
                  <Badge key={platform} variant="outline" className="text-xs">
                    {PLATFORM_NAMES[platform]}
                  </Badge>
                ))}
              </div>
              <span className="text-sm text-gray-500">•</span>
              <span className="text-sm text-gray-500">
                {categorySelection.category?.name}
              </span>
            </div>
            
            {isSendingMessage && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                v0 is working...
              </div>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 flex flex-col p-0">
          {/* Messages */}
          <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[450px]"
          >
            {chatMessages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  message.type === 'user'
                    ? 'bg-[#0052FF] text-white'
                    : 'bg-purple-100 text-purple-700'
                }`}>
                  {message.type === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                
                {/* Message Content */}
                <div className={`flex-1 max-w-[80%] ${message.type === 'user' ? 'text-right' : 'text-left'}`}>
                  <div className={`inline-block rounded-lg px-4 py-3 text-sm ${
                    message.type === 'user'
                      ? 'bg-[#0052FF] text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {renderMessageContent(message)}
                  </div>
                  
                  <div className={`text-xs text-gray-500 mt-1 ${
                    message.type === 'user' ? 'text-right' : 'text-left'
                  }`}>
                    {message.type === 'user' ? 'You' : 'v0'} • {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            
            {isGenerating && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="inline-block bg-gray-100 text-gray-800 rounded-lg px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      I'm updating your app with the requested changes...
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    v0 • Working...
                  </div>
                </div>
              </div>
            )}
          </div>
          
          <Separator />
          
          {/* Message Input */}
          <div className="p-4">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Textarea
                  ref={textareaRef}
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask me to modify your app, add features, change colors, etc."
                  className="min-h-[50px] max-h-[120px] resize-none pr-12 text-sm"
                  disabled={isSendingMessage || isGenerating}
                />
                <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                  {currentMessage.length}/500
                </div>
              </div>
              <Button
                onClick={handleSendMessage}
                disabled={!currentMessage.trim() || isSendingMessage || isGenerating}
                className="bg-[#0052FF] hover:bg-[#0052FF]/90 self-end"
                size="sm"
              >
                {isSendingMessage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            
            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
              <span>Press ⌘+Enter to send</span>
              <span className="flex items-center gap-1">
                {generatedApp.status === 'completed' ? (
                  <>
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    Ready for modifications
                  </>
                ) : (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Generating...
                  </>
                )}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Suggestions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          "Change the color scheme",
          "Add a contact form", 
          "Make it more modern",
          "Add animations"
        ].map((suggestion) => (
          <Button
            key={suggestion}
            variant="outline"
            size="sm"
            onClick={() => setCurrentMessage(suggestion)}
            disabled={isSendingMessage || isGenerating}
            className="text-xs h-8 justify-start"
          >
            {suggestion}
          </Button>
        ))}
      </div>

      {/* Tips */}
      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg text-sm">
        <div className="text-blue-800">
          <strong>💡 Tips:</strong> Be specific with your requests. Try "Make the header blue" instead of "change colors"
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-7 text-xs">
            <Code className="w-3 h-3 mr-1" />
            View Code
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs">
            <Download className="w-3 h-3 mr-1" />
            Export
          </Button>
        </div>
      </div>
    </div>
  );
}
