'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  Loader2, 
  Info, 
  Settings,
  Sparkles,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Platform, AppType, CategorySelection } from '../_types/create-app-types';

interface GenerationStepProps {
  userPrompt: string;
  enhancedPrompt: string;
  isGenerating: boolean;
  selectedPlatforms: Platform[];
  appType: AppType;
  categorySelection: CategorySelection;
  onPromptChange: (prompt: string) => void;
  onGenerate: () => Promise<boolean>;
  onCancel: () => void;
  errors: Record<string, string>;
}

const PLATFORM_NAMES = {
  'base-app': 'Base App',
  'farcaster': 'Farcaster',
  'telegram': 'Telegram',
  'pwa': 'PWA'
};

const APP_TYPE_NAMES: Record<AppType, string> = {
  'web3-dapp': 'Web3 DApp',
  'social-app': 'Social App',
  'utility-app': 'Utility App',
  'game': 'Game',
  'defi': 'DeFi App',
  'nft': 'NFT App',
  'dao': 'DAO Tool'
};

const EXAMPLES = [
  "A daily mood tracker where friends can see each other's vibes and send supportive messages",
  "A simple photo sharing app where users can remix each other's pictures with fun filters",
  "A weekly challenge app where groups compete in friendly activities like step counting",
  "A community bulletin board where neighbors can post local events and recommendations",
  "A gratitude journal where friends can celebrate each other's positive moments",
  "A recipe sharing app where users can rate and suggest improvements to each other's dishes"
];

export function GenerationStep({
  userPrompt,
  isGenerating,
  selectedPlatforms,
  appType,
  categorySelection,
  onPromptChange,
  onGenerate,
  onCancel,
  errors
}: GenerationStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [currentExample, setCurrentExample] = useState(0);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [userPrompt]);

  // Rotate example every 3 seconds
  useEffect(() => {
    if (!userPrompt.trim()) {
      const interval = setInterval(() => {
        setCurrentExample((prev) => (prev + 1) % EXAMPLES.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [userPrompt]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (userPrompt.trim() && !isGenerating) {
        onGenerate();
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Describe your app
        </h1>
        <p className="text-lg text-gray-600">
          Tell us what you want to build and we&apos;ll generate it for you.
        </p>
      </div>

      {/* Error Display */}
      {(errors.generation_prompt || errors.prompt || errors.generation) && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">
            {errors.generation_prompt || errors.prompt || errors.generation}
          </p>
        </div>
      )}

      {/* Main Input Area */}
      <div className="relative mb-6">
        <div className="relative border border-gray-200 rounded-xl bg-background shadow-sm focus-within:border-[#0052FF] focus-within:ring-2 focus-within:ring-[#0052FF]/10 transition-all">
          {/* Configuration Banner */}
          <div className="flex items-center justify-between p-3 bg-gray-50 border-b border-gray-100 rounded-t-xl">
            <div className="text-sm text-gray-600">
              Ready to describe your {categorySelection.category?.name.toLowerCase() || 'app'}
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowConfig(!showConfig)}
              className="text-gray-500 hover:text-gray-700 h-7 px-2"
            >
              {showConfig ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>

          {/* Configuration Details (Collapsible) - Simplified */}
          {showConfig && (
            <div className="p-4 bg-gray-50 border-b border-gray-100 space-y-2 text-sm">
              <div className="text-gray-700">
                <strong>Current Configuration:</strong> This information is also available in Settings above.
              </div>
            </div>
          )}

          {/* Textarea */}
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={userPrompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                userPrompt.trim() 
                  ? "" 
                  : EXAMPLES[currentExample]
              }
              className="min-h-[240px] max-h-[400px] resize-none border-0 focus:ring-0 rounded-none text-base leading-relaxed p-4"
              disabled={isGenerating}
            />
          </div>

          {/* Bottom Bar */}
          <div className="flex items-center justify-between p-3 bg-gray-50 border-t border-gray-100 rounded-b-xl">
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span>{userPrompt.length}/1000</span>
              {userPrompt.trim() && (
                <span className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Press ⌘+Enter to generate
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {/* Configuration Modal */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700 h-8 px-3">
                    <Settings className="h-4 w-4 mr-1" />
                    Settings
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>App Configuration</DialogTitle>
                    <DialogDescription>
                      Current settings for your app generation.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700">App Type</label>
                      <div className="mt-1">
                        <Badge className="bg-[#0052FF] text-white">
                          {APP_TYPE_NAMES[appType]}
                        </Badge>
                      </div>
                    </div>
                    
                    {categorySelection.category && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">Category</label>
                        <div className="mt-1">
                          <Badge 
                            variant="outline"
                            style={{ 
                              backgroundColor: `${categorySelection.category.color}10`,
                              borderColor: categorySelection.category.color
                            }}
                          >
                            <span className="mr-1">{categorySelection.category.icon}</span>
                            {categorySelection.category.name}
                          </Badge>
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <label className="text-sm font-medium text-gray-700">Target Platforms</label>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {selectedPlatforms.map(platform => (
                          <Badge key={platform} variant="outline">
                            {PLATFORM_NAMES[platform]}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    {categorySelection.tags.length > 0 && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">Tags</label>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {categorySelection.tags.map(tag => (
                            <Badge 
                              key={tag.id} 
                              variant="outline"
                              style={{ 
                                backgroundColor: `${tag.color}10`,
                                borderColor: tag.color
                              }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>

              {/* Generate/Cancel Button */}
              {!isGenerating ? (
                <Button
                  onClick={onGenerate}
                  disabled={!userPrompt.trim()}
                  className="bg-[#0052FF] hover:bg-[#0052FF]/90 h-8 px-4"
                  size="sm"
                >
                  <Send className="h-4 w-4 mr-1" />
                  Generate
                </Button>
              ) : (
                <Button
                  onClick={onCancel}
                  variant="outline"
                  className="h-8 px-4 border-gray-300"
                  size="sm"
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Generation Status */}
      {isGenerating && (
        <div className="text-center py-8">
          <div className="inline-flex items-center gap-3 px-6 py-3 bg-[#0052FF]/5 border border-[#0052FF]/10 rounded-lg">
            <Loader2 className="h-5 w-5 text-[#0052FF] animate-spin" />
            <span className="text-[#0052FF] font-medium">
              Generating your {categorySelection.category?.name.toLowerCase() || 'app'}...
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-3">
            This usually takes 1-2 minutes. We&apos;ll show progress below when ready.
          </p>
        </div>
      )}

      {/* Tips */}
      {!isGenerating && !userPrompt.trim() && (
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Info className="h-4 w-4" />
            <span>Be specific about features, user experience, and social interactions for best results</span>
          </div>
        </div>
      )}
    </div>
  );
}
