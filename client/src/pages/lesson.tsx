import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Zap, ArrowLeft, Send, Code2, BookOpen, CheckCircle2,
  Loader2, Sparkles, ChevronRight, RotateCcw,
} from "lucide-react";
import type { ChatMessage } from "@shared/schema";

interface SessionData {
  id: number;
  sessionId: string;
  learningPath: string;
  currentStep: number;
  conversationHistory: ChatMessage[];
}

export default function Lesson() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: session, isLoading } = useQuery<SessionData>({
    queryKey: ["/api/sessions", sessionId],
  });

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [session?.conversationHistory, streamingMessage, scrollToBottom]);

  const startLesson = useMutation({
    mutationFn: async () => {
      setIsStreaming(true);
      setStreamingMessage("");
      const response = await fetch(`/api/sessions/${sessionId}/generate-lesson`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to start lesson");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.content) {
              full += parsed.content;
              setStreamingMessage(full);
            }
            if (parsed.done) {
              setStreamingMessage("");
              setIsStreaming(false);
              queryClient.invalidateQueries({ queryKey: ["/api/sessions", sessionId] });
            }
          } catch {}
        }
      }
    },
    onError: () => {
      setIsStreaming(false);
      toast({ title: "Error", description: "Could not load lesson.", variant: "destructive" });
    },
  });

  const submitCode = useMutation({
    mutationFn: async (userCode: string) => {
      setIsStreaming(true);
      setStreamingMessage("");
      const response = await fetch(`/api/sessions/${sessionId}/review-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: userCode }),
      });
      if (!response.ok) throw new Error("Failed to submit code");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.content) {
              full += parsed.content;
              setStreamingMessage(full);
            }
            if (parsed.done) {
              setStreamingMessage("");
              setIsStreaming(false);
              setCode("");
              queryClient.invalidateQueries({ queryKey: ["/api/sessions", sessionId] });
            }
          } catch {}
        }
      }
    },
    onError: () => {
      setIsStreaming(false);
      toast({ title: "Error", description: "Could not review code.", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (session && session.conversationHistory.length <= 1) {
      startLesson.mutate();
    }
  }, [session?.sessionId]);

  const handleSubmitCode = () => {
    if (!code.trim() || isStreaming) return;
    submitCode.mutate(code);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmitCode();
    }
  };

  const messages = session?.conversationHistory?.filter((m) => m.role !== "system") || [];
  const currentStep = session?.currentStep || 1;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <LessonHeader learningPath="" onBack={() => setLocation("/")} />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
            <p className="text-muted-foreground">Loading your lesson...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <LessonHeader
        learningPath={session?.learningPath || ""}
        onBack={() => setLocation("/")}
      />

      <div className="flex-1 flex flex-col lg:flex-row gap-0 lg:gap-0 overflow-hidden">
        <div className="w-full lg:w-72 xl:w-80 border-b lg:border-b-0 lg:border-r border-border/50 flex-shrink-0">
          <StepsSidebar currentStep={currentStep} learningPath={session?.learningPath || ""} />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 p-4 md:p-6">
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg, i) => (
                <MessageBubble key={i} message={msg} />
              ))}
              {streamingMessage && (
                <MessageBubble
                  message={{ role: "assistant", content: streamingMessage }}
                  isStreaming
                />
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="border-t border-border/50 p-4 md:p-6 bg-card/30 backdrop-blur-sm">
            <div className="max-w-3xl mx-auto">
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                    <Code2 className="w-3.5 h-3.5" />
                    Your Code
                  </div>
                  <Textarea
                    ref={textareaRef}
                    data-testid="input-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write your code here..."
                    className="min-h-[120px] pt-9 font-mono text-sm resize-none bg-background/60 border-border/50 focus:border-blue-500/50 transition-colors"
                    disabled={isStreaming}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground hidden sm:block">
                    Press Ctrl+Enter to submit
                  </p>
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      data-testid="button-next-lesson"
                      variant="secondary"
                      size="sm"
                      onClick={() => startLesson.mutate()}
                      disabled={isStreaming}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                      Next Step
                    </Button>
                    <Button
                      data-testid="button-submit-code"
                      size="sm"
                      onClick={handleSubmitCode}
                      disabled={!code.trim() || isStreaming}
                    >
                      {isStreaming ? (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      Submit Code
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LessonHeader({ learningPath, onBack }: { learningPath: string; onBack: () => void }) {
  return (
    <header className="border-b border-border/50 backdrop-blur-sm bg-background/80 sticky top-0 z-50">
      <div className="px-4 md:px-6 py-3 flex items-center gap-3">
        <Button
          data-testid="button-back"
          variant="ghost"
          size="icon"
          onClick={onBack}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="w-8 h-8 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">VibeCode AI</span>
          {learningPath && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs">{learningPath}</Badge>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function StepsSidebar({ currentStep, learningPath }: { currentStep: number; learningPath: string }) {
  const steps = Array.from({ length: Math.max(currentStep, 5) }, (_, i) => i + 1);

  return (
    <div className="p-4 h-full">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-4 h-4 text-blue-400" />
        <h2 className="text-sm font-semibold">Lesson Progress</h2>
      </div>
      <div className="space-y-1.5">
        {steps.map((step) => {
          const isCompleted = step < currentStep;
          const isCurrent = step === currentStep;
          const isFuture = step > currentStep;

          return (
            <div
              key={step}
              data-testid={`step-indicator-${step}`}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                isCurrent
                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  : isCompleted
                  ? "text-muted-foreground"
                  : "text-muted-foreground/50"
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                isCompleted
                  ? "bg-emerald-500/20 text-emerald-400"
                  : isCurrent
                  ? "bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/40"
                  : "bg-muted/50 text-muted-foreground/50"
              }`}>
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  step
                )}
              </div>
              <span className={isFuture ? "opacity-50" : ""}>
                Step {step}
              </span>
              {isCurrent && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MessageBubble({ message, isStreaming = false }: { message: ChatMessage; isStreaming?: boolean }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`} data-testid={`message-${message.role}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser
          ? "bg-blue-500/20 text-blue-400"
          : "bg-gradient-to-br from-purple-500/20 to-blue-500/20 text-purple-400"
      }`}>
        {isUser ? (
          <Code2 className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        )}
      </div>
      <div className={`flex-1 max-w-[85%] ${isUser ? "flex justify-end" : ""}`}>
        <Card className={`px-4 py-3 ${
          isUser
            ? "bg-blue-500/10 border-blue-500/20"
            : "bg-card/60 border-border/50"
        }`}>
          <div className={`text-sm leading-relaxed whitespace-pre-wrap ${
            isUser ? "font-mono text-blue-100" : ""
          }`}>
            {message.content}
            {isStreaming && (
              <span className="inline-block w-1.5 h-4 bg-blue-400 ml-0.5 animate-pulse rounded-sm" />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
