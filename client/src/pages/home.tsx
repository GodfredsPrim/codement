import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Code2, Globe, Link2, Sparkles, Zap, BookOpen } from "lucide-react";

const paths = [
  {
    id: "Web Development",
    title: "Web Development",
    description: "Learn HTML, CSS, JavaScript and build websites from scratch",
    icon: Globe,
    gradient: "from-blue-500/20 to-cyan-500/20",
    borderGlow: "group-hover:shadow-blue-500/25",
    iconColor: "text-blue-400",
  },
  {
    id: "Python",
    title: "Python",
    description: "Master Python programming with real-world projects and automation",
    icon: Code2,
    gradient: "from-purple-500/20 to-pink-500/20",
    borderGlow: "group-hover:shadow-purple-500/25",
    iconColor: "text-purple-400",
  },
  {
    id: "Blockchain",
    title: "Blockchain",
    description: "Understand blockchain technology, smart contracts and Web3 development",
    icon: Link2,
    gradient: "from-emerald-500/20 to-teal-500/20",
    borderGlow: "group-hover:shadow-emerald-500/25",
    iconColor: "text-emerald-400",
  },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSelectPath = async (pathId: string) => {
    setLoading(pathId);
    try {
      const res = await apiRequest("POST", "/api/sessions", { learningPath: pathId });
      const data = await res.json();
      setLocation(`/lesson/${data.sessionId}`);
    } catch (error) {
      toast({
        title: "Something went wrong",
        description: "Could not start your lesson. Please try again.",
        variant: "destructive",
      });
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold tracking-tight">VibeCode AI</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16">
        <div className="max-w-3xl w-full text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Learning
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 bg-gradient-to-r from-white via-blue-100 to-purple-200 bg-clip-text text-transparent">
            Learn to Code,{" "}
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Step by Step
            </span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto leading-relaxed">
            Your personal AI coding mentor. Learn at your pace with interactive lessons, 
            hands-on tasks, and instant feedback designed for beginners in Africa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl w-full">
          {paths.map((path) => (
            <Card
              key={path.id}
              data-testid={`card-path-${path.id.toLowerCase().replace(/\s+/g, "-")}`}
              className={`group relative cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm transition-all duration-300 hover:shadow-xl ${path.borderGlow}`}
              onClick={() => !loading && handleSelectPath(path.id)}
            >
              <div className={`absolute inset-0 rounded-[inherit] bg-gradient-to-br ${path.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
              <div className="relative p-6 flex flex-col items-center text-center gap-4">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${path.gradient} flex items-center justify-center`}>
                  <path.icon className={`w-7 h-7 ${path.iconColor}`} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-1.5">{path.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{path.description}</p>
                </div>
                <Button
                  data-testid={`button-start-${path.id.toLowerCase().replace(/\s+/g, "-")}`}
                  className="w-full mt-2"
                  disabled={loading !== null}
                >
                  {loading === path.id ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Starting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Start Learning
                    </span>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-16 flex items-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            Interactive Lessons
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            Hands-on Practice
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-400" />
            AI Feedback
          </div>
        </div>
      </main>
    </div>
  );
}
