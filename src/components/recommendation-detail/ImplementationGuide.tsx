import { useState, useEffect } from 'react';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';

interface ImplementationGuideProps {
  implementation_guide: string;
}

const LANG_STORAGE_KEY = 'preto_impl_guide_lang';

type LangKey = 'python' | 'nodejs' | 'go' | 'curl';

const LANG_LABELS: Record<LangKey, string> = {
  python: 'Python',
  nodejs: 'Node.js',
  go: 'Go',
  curl: 'cURL',
};

function extractBlock(guide: string, lang: LangKey): string | null {
  const aliases: Record<LangKey, string[]> = {
    python: ['python', 'py'],
    nodejs: ['javascript', 'js', 'nodejs', 'node', 'typescript', 'ts'],
    go: ['go', 'golang'],
    curl: ['curl', 'bash', 'sh', 'shell'],
  };
  for (const alias of aliases[lang]) {
    const re = new RegExp('```' + alias + '\\s*\\n([\\s\\S]*?)```', 'i');
    const m = guide.match(re);
    if (m) return m[1].trim();
  }
  return null;
}

export default function ImplementationGuide({ implementation_guide }: ImplementationGuideProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<LangKey>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as LangKey | null;
    return saved || 'python';
  });

  const blocks: Partial<Record<LangKey, string>> = {
    python: extractBlock(implementation_guide, 'python') ?? undefined,
    nodejs: extractBlock(implementation_guide, 'nodejs') ?? undefined,
    go: extractBlock(implementation_guide, 'go') ?? undefined,
    curl: extractBlock(implementation_guide, 'curl') ?? undefined,
  };

  const availableLangs = (Object.keys(blocks) as LangKey[]).filter((k) => blocks[k]);
  const hasLangBlocks = availableLangs.length > 0;

  // Ensure activeTab is valid once blocks are known
  useEffect(() => {
    if (hasLangBlocks && !blocks[activeTab]) {
      const first = availableLangs[0];
      setActiveTab(first);
    }
  }, []);

  const handleTabChange = (lang: string) => {
    const l = lang as LangKey;
    setActiveTab(l);
    localStorage.setItem(LANG_STORAGE_KEY, l);
  };

  const handleCopy = async () => {
    const content = hasLangBlocks ? (blocks[activeTab] ?? '') : implementation_guide;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available
    }
  };

  const CodeBlock = ({ code }: { code: string }) => (
    <div className="relative">
      <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
        <pre className="text-sm text-gray-100 font-mono whitespace-pre-wrap break-words">
          <code>{code}</code>
        </pre>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-2 right-2 h-7 text-xs text-gray-400 hover:text-gray-100 hover:bg-gray-700"
        onClick={handleCopy}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 mr-1" />
            Copied ✓
          </>
        ) : (
          <>
            <Copy className="w-3 h-3 mr-1" />
            Copy
          </>
        )}
      </Button>
    </div>
  );

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <button
          className="flex items-center justify-between w-full text-left"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <div>
            <CardTitle>Implementation Guide</CardTitle>
            <CardDescription className="mt-0.5">Code examples to implement this optimization</CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0" tabIndex={-1} asChild>
            <span>{open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</span>
          </Button>
        </button>
      </CardHeader>
      {open && (
        <CardContent>
          {hasLangBlocks ? (
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className="mb-3">
                {availableLangs.map((lang) => (
                  <TabsTrigger key={lang} value={lang}>
                    {LANG_LABELS[lang]}
                  </TabsTrigger>
                ))}
              </TabsList>
              {availableLangs.map((lang) => (
                <TabsContent key={lang} value={lang}>
                  <CodeBlock code={blocks[lang]!} />
                </TabsContent>
              ))}
            </Tabs>
          ) : (
            <CodeBlock code={implementation_guide} />
          )}
        </CardContent>
      )}
    </Card>
  );
}
