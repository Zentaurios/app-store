'use client';

import React, { useState, useEffect } from 'react';
import { useAppGeneration } from '../_hooks/use-app-generation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { 
  ArrowLeft, 
  Settings, 
  Zap, 
  CheckCircle,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { GenerationStep } from './simplified-generation-step';
import { ConfigurationStep } from './configuration-step';
import { GenerationProgress } from './generation-progress';
import { ErrorRecovery } from './error-recovery';
import { PreviewWithChat } from './preview-with-chat';
import toast from 'react-hot-toast';

export function SimplifiedCreateInterface() {
  const {
    state,
    updateState,
    resetState,
    setCategory,
    setSubcategory,
    setTags,
    startGeneration,
    cancelGeneration,
    retryGeneration,
    hasErrors,
    canProceed
  } = useAppGeneration();

  // Force users to start with configuration
  const [currentView, setCurrentView] = useState<'setup' | 'generate'>('setup');
  const [hasCompletedSetup, setHasCompletedSetup] = useState(false);

  // Check if configuration is complete
  const isConfigurationComplete = Boolean(
    state.categorySelection.category &&
    state.appType &&
    state.selectedPlatforms.length > 0
  );

  // Check if user has completed the step-by-step flow properly
  const hasCompletedStepByStep = Boolean(
    state.categorySelection.category &&
    state.appType &&
    state.selectedPlatforms.length > 0
  );

  // Update completion status when configuration changes - PREVENT auto-advancement
  useEffect(() => {
    // Only allow manual advancement - never auto-switch views
    if (hasCompletedStepByStep && !hasCompletedSetup) {
      setHasCompletedSetup(true);
    } else if (!hasCompletedStepByStep && hasCompletedSetup) {
      setHasCompletedSetup(false);
      // Only show warning, don't auto-switch views
      if (currentView === 'generate') {
        toast.error('Configuration incomplete - please return to setup');
      }
    }
  }, [hasCompletedStepByStep, hasCompletedSetup, currentView]);

  // Handle generation
  const handleGenerate = async () => {
    if (!isConfigurationComplete) {
      toast.error('Please complete all configuration steps first');
      setCurrentView('setup');
      return false;
    }

    const success = await startGeneration();
    return success;
  };

  // Handle proceed to generation - with better validation
  const handleProceedToGeneration = () => {
    if (!state.categorySelection.category) {
      toast.error('Please select a category first');
      return;
    }
    if (!state.appType) {
      toast.error('Please select an app type');
      return;
    }
    if (state.selectedPlatforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }
    
    setCurrentView('generate');
    toast.success('Setup complete! Now describe your app.');
  };

  // Handle back to setup
  const handleBackToSetup = () => {
    if (state.isGenerating) {
      toast.error('Cannot change configuration while generating');
      return;
    }
    setCurrentView('setup');
  };

  // Get completion progress for setup
  const getSetupProgress = () => {
    let completed = 0;
    const total = 4; // category, subcategory, tags, platforms
    
    if (state.categorySelection.category) completed++;
    if (state.categorySelection.subcategory) completed++; // Count even though optional
    if (state.categorySelection.tags.length > 0) completed++; // Count even though optional  
    if (state.selectedPlatforms.length > 0) completed++;
    
    return { completed, total, percentage: Math.round((completed / total) * 100) };
  };

  const setupProgress = getSetupProgress();

  // Helper to determine what to show in generation view
  const getGenerationViewState = () => {
    console.log('🔍 Generation View State Debug:', {
      hasGeneratedApp: !!state.generatedApp,
      status: state.generatedApp?.status,
      isGenerating: state.isGenerating,
      demoUrl: state.generatedApp?.demoUrl
    });
    
    if (!state.generatedApp) {
      return 'prompt'; // Show prompt input
    }
    
    const status = state.generatedApp.status;
    if (status === 'generating' || status === 'pending') {
      return 'progress'; // Show progress
    }
    
    if (status === 'completed') {
      return 'preview'; // Show preview
    }
    
    if (status === 'error' || status === 'failed') {
      return 'error'; // Show error (handled by hasErrors)
    }
    
    return 'prompt'; // Default fallback
  };

  const generationViewState = getGenerationViewState();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="border-b border-gray-200/50 bg-white/80 backdrop-blur-sm sticky top-16 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Create Your App</h1>
              <p className="text-sm text-gray-600">
                {currentView === 'setup' 
                  ? `Complete setup (${setupProgress.completed}/${setupProgress.total} steps)` 
                  : generationViewState === 'progress' 
                    ? "Generating your app..."
                    : generationViewState === 'preview'
                      ? "Preview and customize your app"
                      : "Describe what you want to build"
                }
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Progress Indicator */}
              {currentView === 'setup' && (
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-[#0052FF] h-2 rounded-full transition-all duration-500"
                      style={{ width: `${setupProgress.percentage}%` }}
                    />
                  </div>
                  <span className="text-gray-600 font-medium">
                    {setupProgress.percentage}%
                  </span>
                </div>
              )}
              
              {/* View Toggle */}
              <div className="flex items-center gap-2">
                <Button
                  variant={currentView === 'setup' ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentView('setup')}
                  disabled={state.isGenerating}
                  className={currentView === 'setup' ? "bg-[#0052FF]" : ""}
                >
                  <Settings className="h-4 w-4 mr-1" />
                  Setup
                  {isConfigurationComplete && (
                    <CheckCircle className="h-3 w-3 ml-1 text-green-500" />
                  )}
                </Button>
                
                <Button
                variant={currentView === 'generate' ? "default" : "outline"}
                size="sm"
                onClick={() => currentView === 'setup' ? handleProceedToGeneration() : null}
                disabled={!hasCompletedSetup || state.isGenerating}
                className={cn(
                currentView === 'generate' ? "bg-[#0052FF]" : "",
                !hasCompletedSetup ? "opacity-50 cursor-not-allowed" : ""
                )}
                >
                {!hasCompletedSetup && <Lock className="h-3 w-3 mr-1" />}
                <Zap className="h-4 w-4 mr-1" />
                {state.generatedApp?.status === 'completed' ? 'Preview' : 'Generate'}
                </Button>
              </div>
              
              {/* Reset Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={resetState}
                disabled={state.isGenerating}
              >
                Reset
              </Button>
            </div>
          </div>
          
          {/* Current Status */}
          {currentView === 'generate' && isConfigurationComplete && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <Badge className="bg-[#0052FF] text-white text-xs">
                {state.appType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Badge>
              {state.categorySelection.category && (
                <Badge 
                  variant="outline" 
                  className="text-xs"
                  style={{ 
                    backgroundColor: `${state.categorySelection.category.color}10`,
                    borderColor: state.categorySelection.category.color
                  }}
                >
                  <span className="mr-1">{state.categorySelection.category.icon}</span>
                  {state.categorySelection.category.name}
                </Badge>
              )}
              <Badge variant="outline" className="text-xs">
                {state.selectedPlatforms.length} platform{state.selectedPlatforms.length !== 1 ? 's' : ''}
              </Badge>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToSetup}
                className="text-xs h-6 px-2"
                disabled={state.isGenerating}
              >
                Edit Setup
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Error Recovery */}
        {hasErrors && (
          <div className="mb-6">
            <ErrorRecovery 
              error={Object.values(state.errors)[0] || 'An error occurred'}
              onRetry={retryGeneration}
              onReset={resetState}
            />
          </div>
        )}

        {/* Setup View */}
        {currentView === 'setup' && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold">App Configuration</h2>
                  <p className="text-sm text-gray-600">
                    Complete all steps to proceed to generation
                  </p>
                </div>
                
                {/* Setup Requirements Checklist - Updated */}
                <div className="text-right">
                  <div className="space-y-1 text-xs">
                    <div className={`flex items-center gap-2 ${state.categorySelection.category ? 'text-green-600' : 'text-gray-500'}`}>
                      {state.categorySelection.category ? <CheckCircle className="h-3 w-3" /> : <div className="h-3 w-3 rounded-full border border-gray-300" />}
                      Select Category
                    </div>
                    <div className={`flex items-center gap-2 ${state.categorySelection.subcategory ? 'text-green-600' : 'text-gray-500'}`}>
                      {state.categorySelection.subcategory ? <CheckCircle className="h-3 w-3" /> : <div className="h-3 w-3 rounded-full border border-gray-300" />}
                      Choose Subcategory (Optional)
                    </div>
                    <div className={`flex items-center gap-2 ${state.categorySelection.tags.length > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                      {state.categorySelection.tags.length > 0 ? <CheckCircle className="h-3 w-3" /> : <div className="h-3 w-3 rounded-full border border-gray-300" />}
                      Add Tags (Optional)
                    </div>
                    <div className={`flex items-center gap-2 ${state.selectedPlatforms.length > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                      {state.selectedPlatforms.length > 0 ? <CheckCircle className="h-3 w-3" /> : <div className="h-3 w-3 rounded-full border border-gray-300" />}
                      Select Platform{state.selectedPlatforms.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
              </div>
              
              <ConfigurationStep
                selectedCategory={state.categorySelection.category}
                selectedSubcategory={state.categorySelection.subcategory}
                selectedTags={state.categorySelection.tags}
                appType={state.appType}
                selectedPlatforms={state.selectedPlatforms}
                onCategoryChange={setCategory}
                onSubcategoryChange={setSubcategory}
                onTagsChange={setTags}
                onAppTypeChange={(appType) => updateState({ appType })}
                onPlatformsChange={(platforms) => updateState({ selectedPlatforms: platforms })}
                onConfigurationComplete={() => {
                  // Handle completion from the configuration step
                  setCurrentView('generate');
                  toast.success('Configuration complete! Now describe your app.');
                }}
                errors={state.errors}
              />
              
              {/* Configuration Progress Info */}
              {hasCompletedStepByStep && (
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-blue-600" />
                    <div>
                      <h4 className="font-medium text-blue-800">Configuration Ready!</h4>
                      <p className="text-sm text-blue-700">
                        Complete the final step to start building your {state.categorySelection.category?.name} app
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Incomplete Setup Warning */}
              {!hasCompletedStepByStep && setupProgress.completed > 0 && (
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    <div>
                      <h4 className="font-medium text-amber-800">Complete Setup First</h4>
                      <p className="text-sm text-amber-700">
                        Follow the step-by-step configuration to proceed to generation
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Generate View - Handle all states properly */}
        {currentView === 'generate' && hasCompletedStepByStep && (
          <div className="space-y-6">
            
            {/* Generation Progress - Show during generating/pending states */}
            {generationViewState === 'progress' && state.generatedApp && (
              <div className="mb-6">
                <GenerationProgress 
                  chatId={state.generatedApp.chatId}
                  platforms={state.selectedPlatforms}
                  status={state.generatedApp.status}
                  onCancel={cancelGeneration}
                  onComplete={(result) => {
                    console.log('Generation completed:', result);
                  }}
                  estimatedTime={120}
                />
              </div>
            )}

            {/* Generation Input - Show when no app or ready for new generation */}
            {generationViewState === 'prompt' && (
              <GenerationStep
                userPrompt={state.userPrompt}
                enhancedPrompt={state.enhancedPrompt}
                isGenerating={state.isGenerating}
                selectedPlatforms={state.selectedPlatforms}
                appType={state.appType}
                categorySelection={state.categorySelection}
                onPromptChange={(prompt) => updateState({ userPrompt: prompt })}
                onGenerate={handleGenerate}
                onCancel={cancelGeneration}
                errors={state.errors}
              />
            )}

            {/* App Generated - Show Preview with Chat */}
            {generationViewState === 'preview' && state.generatedApp && (
              <>
                {/* Success Banner */}
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <h3 className="font-semibold text-green-800">
                          {state.categorySelection.category?.name} App Generated!
                        </h3>
                        <p className="text-sm text-green-700">
                          Preview your app below and chat with v0 to make any changes.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Preview with Chat Interface */}
                <PreviewWithChat
                  generatedApp={state.generatedApp}
                  selectedPlatforms={state.selectedPlatforms}
                  categorySelection={state.categorySelection}
                  originalPrompt={state.userPrompt}
                  onEditRequest={async (prompt) => {
                    // Handle edit requests by sending them back to v0
                    updateState({ userPrompt: prompt });
                    await startGeneration();
                  }}
                  onDeployRequest={() => {
                    // Handle deploy request - this can be implemented later
                    toast.success('Deploy feature coming soon!');
                  }}
                  isGenerating={state.isGenerating}
                />
              </>
            )}

            {/* Bottom Actions - Only show when in prompt state */}
            {generationViewState === 'prompt' && (
              <div className="mt-8 flex items-center justify-between pt-6 border-t border-gray-200">
                <Button
                  variant="ghost"
                  onClick={handleBackToSetup}
                  className="text-gray-600"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Setup
                </Button>
                
                <div className="text-sm text-gray-500 text-center">
                  {state.userPrompt.trim() 
                    ? 'Ready to generate your app'
                    : 'Describe your app to get started'
                  }
                </div>
                
                <Button
                  onClick={handleGenerate}
                  disabled={!state.userPrompt.trim() || !canProceed}
                  className="bg-[#0052FF] hover:bg-[#0052FF]/90"
                >
                  <Zap className="h-4 w-4 mr-2" />
                  Generate App
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
