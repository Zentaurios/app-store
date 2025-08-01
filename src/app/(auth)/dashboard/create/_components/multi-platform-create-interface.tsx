'use client';

import React, { useState, useEffect } from 'react';
import { useAppGeneration } from '../_hooks/use-app-generation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  ArrowRight, 
  Settings, 
  Zap, 
  Eye, 
  Rocket,
  Save,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { ConfigurationStep } from './configuration-step';
import { GenerationStep } from './simplified-generation-step';
import { PreviewStep } from './preview-step';
import { DeploymentStep } from './deployment-step';
import { GenerationProgress } from './generation-progress';
import { ErrorRecovery } from './error-recovery';
import type { DeploymentStep as StepType } from '../_types/create-app-types';

const STEP_ICONS = {
  configure: Settings,
  generate: Zap,
  preview: Eye,
  deploy: Rocket
};

const STEP_TITLES = {
  configure: 'Configure App',
  generate: 'Generate Code',
  preview: 'Preview & Test',
  deploy: 'Deploy App'
};

const STEP_DESCRIPTIONS = {
  configure: 'Select category, platforms, and app type',
  generate: 'Describe your app and generate the code',
  preview: 'Test your app across all platforms',
  deploy: 'Deploy to production and go live'
};

export function MultiPlatformCreateInterface() {
  const {
    state,
    lastSaved,
    updateState,
    resetState,
    nextStep,
    previousStep,
    goToStep,
    setCategory,
    setSubcategory,
    addTag,
    removeTag,
    setTags,
    validateCurrentState,
    startGeneration,
    cancelGeneration,
    retryGeneration,
    saveDraft,
    loadDraft,
    clearDraft,
    isValid,
    canProceed,
    hasErrors,
    hasWarnings,
    completionPercentage
  } = useAppGeneration();

  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing draft on mount
  useEffect(() => {
    const checkForDraft = () => {
      try {
        const draftExists = localStorage.getItem('app-generation-draft');
        if (draftExists) {
          setShowDraftPrompt(true);
        }
      } catch (error) {
        console.warn('Failed to check for draft:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkForDraft();
  }, []);

  // Handle draft loading
  const handleLoadDraft = () => {
    const loaded = loadDraft();
    if (loaded) {
      setShowDraftPrompt(false);
    }
  };

  const handleIgnoreDraft = () => {
    clearDraft();
    setShowDraftPrompt(false);
  };

  // Handle step navigation
  const handleNextStep = async () => {
    if (state.currentStep === 'configure' && canProceed) {
      nextStep();
    } else if (state.currentStep === 'generate' && canProceed) {
      const success = await startGeneration();
      if (success) {
        // Generation will automatically advance to preview when complete
      }
    } else if (canProceed) {
      nextStep();
    }
  };

  const handlePreviousStep = () => {
    if (state.isGenerating) {
      cancelGeneration();
    }
    previousStep();
  };

  // Auto-save indicator
  const getAutoSaveStatus = () => {
    if (!lastSaved) return null;
    
    const secondsAgo = Math.floor((Date.now() - lastSaved.getTime()) / 1000);
    if (secondsAgo < 60) {
      return `Saved ${secondsAgo}s ago`;
    } else if (secondsAgo < 3600) {
      return `Saved ${Math.floor(secondsAgo / 60)}m ago`;
    } else {
      return `Saved ${Math.floor(secondsAgo / 3600)}h ago`;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#0052FF]" />
          <p className="text-sm text-muted-foreground">Loading app creator...</p>
        </div>
      </div>
    );
  }

  // Draft prompt modal
  if (showDraftPrompt) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Save className="h-5 w-5 text-[#0052FF]" />
              Draft Found
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              We found a saved draft of your app creation. Would you like to continue where you left off?
            </p>
            <div className="flex gap-2">
              <Button onClick={handleLoadDraft} className="flex-1">
                Continue Draft
              </Button>
              <Button variant="outline" onClick={handleIgnoreDraft} className="flex-1">
                Start Fresh
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const steps: StepType[] = ['configure', 'generate', 'preview', 'deploy'];
  const currentStepIndex = steps.indexOf(state.currentStep);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header - Fixed under navbar */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Create Your App</h1>
              <p className="text-sm text-muted-foreground">
                Build multi-platform apps with AI assistance
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Auto-save status */}
              {getAutoSaveStatus() && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  {getAutoSaveStatus()}
                </div>
              )}
              
              {/* Draft actions */}
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={saveDraft}
                  disabled={state.isGenerating}
                >
                  <Save className="h-4 w-4 mr-1" />
                  Save Draft
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={resetState}
                  disabled={state.isGenerating}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Reset
                </Button>
              </div>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Progress: {Math.round(completionPercentage)}%
              </span>
              <span className="text-xs text-muted-foreground">
                Step {currentStepIndex + 1} of {steps.length}
              </span>
            </div>
            <Progress value={completionPercentage} className="h-2" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Steps Navigation - Horizontal */}
        <div className="mb-6">
          <div className="flex items-center gap-3 p-4 bg-background rounded-lg border shadow-sm">
            {steps.map((step, index) => {
              const Icon = STEP_ICONS[step];
              const isCompleted = index < currentStepIndex || 
                (step === 'generate' && state.generatedApp?.status === 'completed') ||
                (step === 'preview' && state.isValidated);
              const isCurrent = step === state.currentStep;
              const isDisabled = index > currentStepIndex + 1 || 
                (index > currentStepIndex && !canProceed);

              return (
                <React.Fragment key={step}>
                  <div
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer min-w-0 flex-1 ${
                      isCurrent 
                        ? 'bg-[#0052FF]/10 border border-[#0052FF]/20' 
                        : isCompleted 
                          ? 'bg-green-50 border border-green-200 hover:bg-green-100' 
                          : isDisabled 
                            ? 'bg-gray-50 border border-gray-200 opacity-50' 
                            : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'
                    }`}
                    onClick={() => !isDisabled && !state.isGenerating && goToStep(step)}
                  >
                    <div className={`p-2 rounded-full flex-shrink-0 ${
                      isCurrent 
                        ? 'bg-[#0052FF] text-white' 
                        : isCompleted 
                          ? 'bg-green-500 text-white' 
                          : 'bg-gray-300 text-gray-600'
                    }`}>
                      {isCompleted ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-medium text-sm truncate ${
                        isCurrent ? 'text-[#0052FF]' : isCompleted ? 'text-green-700' : 'text-gray-700'
                      }`}>
                        {STEP_TITLES[step]}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {STEP_DESCRIPTIONS[step]}
                      </p>
                      
                      {/* Step status indicators */}
                      {isCurrent && state.isGenerating && (
                        <div className="flex items-center gap-1 mt-1">
                          <Loader2 className="h-3 w-3 animate-spin text-[#0052FF]" />
                          <span className="text-xs text-[#0052FF]">Generating...</span>
                        </div>
                      )}
                      
                      {step === state.currentStep && hasErrors && (
                        <div className="flex items-center gap-1 mt-1">
                          <AlertTriangle className="h-3 w-3 text-red-500" />
                          <span className="text-xs text-red-600">Issues</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Arrow between steps */}
                  {index < steps.length - 1 && (
                    <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
            {/* Error Recovery */}
            {hasErrors && (
              <ErrorRecovery 
                error={Object.values(state.errors)[0] || 'An error occurred'}
                onRetry={retryGeneration}
                onReset={resetState}
              />
            )}

            {/* Generation Progress */}
            {state.isGenerating && state.generatedApp && (
              <GenerationProgress 
                chatId={state.generatedApp.chatId}
                platforms={state.selectedPlatforms}
                status={state.generatedApp.status}
                onCancel={cancelGeneration}
                onComplete={(result) => {
                  console.log('Generation completed:', result);
                  // The hook should handle this automatically
                }}
                estimatedTime={120} // 2 minutes estimated
              />
            )}

            {/* Warnings */}
            {hasWarnings && (
              <Card className="border-amber-200 bg-amber-50">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div className="space-y-2">
                      <h4 className="font-medium text-amber-800">Recommendations</h4>
                      <ul className="space-y-1">
                        {Object.values(state.warnings).map((warning, index) => (
                          <li key={index} className="text-sm text-amber-700">
                            • {warning}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step Content */}
            <Card className="min-h-[400px]">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-lg">
                      {React.createElement(STEP_ICONS[state.currentStep], { 
                        className: "h-5 w-5 text-[#0052FF]" 
                      })}
                      {STEP_TITLES[state.currentStep]}
                    </CardTitle>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {STEP_DESCRIPTIONS[state.currentStep]}
                    </p>
                  </div>
                  
                  {/* Platform badges */}
                  {state.selectedPlatforms.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {state.selectedPlatforms.map(platform => (
                        <Badge key={platform} variant="secondary" className="text-xs">
                          {platform}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <Separator />
              </CardHeader>
              
              <CardContent className="pt-0 space-y-6">
                {state.currentStep === 'configure' && (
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
                    errors={state.errors}
                  />
                )}
                
                {state.currentStep === 'generate' && (
                  <GenerationStep
                    userPrompt={state.userPrompt}
                    enhancedPrompt={state.enhancedPrompt}
                    isGenerating={state.isGenerating}
                    selectedPlatforms={state.selectedPlatforms}
                    appType={state.appType}
                    categorySelection={state.categorySelection}
                    onPromptChange={(prompt) => updateState({ userPrompt: prompt })}
                    onGenerate={startGeneration}
                    onCancel={cancelGeneration}
                    errors={state.errors}
                  />
                )}
                
                {state.currentStep === 'preview' && (
                  <PreviewStep
                    generatedApp={state.generatedApp}
                    selectedPlatforms={state.selectedPlatforms}
                    isValidated={state.isValidated}
                    onValidationComplete={(isValid) => updateState({ isValidated: isValid })}
                    errors={state.errors}
                  />
                )}
                
                {state.currentStep === 'deploy' && state.generatedApp && (
                  <DeploymentStep
                    generatedApp={state.generatedApp}
                    selectedPlatforms={state.selectedPlatforms}
                    onDeploymentComplete={(deployments) => {
                      // Handle successful deployment
                      console.log('Deployments completed:', deployments);
                      // You can add additional logic here like showing success message,
                      // redirecting to dashboard, etc.
                      toast.success(`Successfully deployed to ${deployments.length} platform(s)!`);
                    }}
                    onPrevious={handlePreviousStep}
                  />
                )}
              </CardContent>
            </Card>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 bg-white rounded-lg border p-4">
            <Button
              variant="outline"
              onClick={handlePreviousStep}
              disabled={currentStepIndex === 0 || state.isGenerating}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            
            <div className="text-sm text-muted-foreground text-center">
              {state.currentStep === 'generate' && !state.isGenerating && canProceed
                ? 'Click Next to start generation'
                : state.isGenerating
                  ? 'Generating your app...'
                  : !canProceed && hasErrors
                    ? 'Please resolve errors to continue'
                    : currentStepIndex === steps.length - 1
                      ? 'Ready to deploy'
                      : 'Continue to next step'
              }
            </div>
            
            <Button
              onClick={handleNextStep}
              disabled={!canProceed || (state.currentStep === 'deploy')}
              className="bg-[#0052FF] hover:bg-[#0052FF]/90"
            >
              {state.currentStep === 'generate' && !state.isGenerating ? (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Generate App
                </>
              ) : state.isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : currentStepIndex === steps.length - 1 ? (
                <>
                  <Rocket className="h-4 w-4 mr-2" />
                  Deploy
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}