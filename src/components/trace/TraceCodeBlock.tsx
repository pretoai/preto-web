import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  content: string;
  language?: 'json' | 'text';
  maxHeight?: string;
}

export default function TraceCodeBlock({ content, language = 'text', maxHeight = '300px' }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Attempt pretty-print if JSON
  let displayContent = content;
  if (language === 'json') {
    try {
      displayContent = JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      displayContent = content;
    }
  }

  return (
    <div className="relative bg-gray-900 rounded-lg overflow-hidden">
      <Button
        size="sm"
        variant="ghost"
        className="absolute top-1.5 right-1.5 h-6 px-2 text-gray-400 hover:text-white hover:bg-gray-700 z-10"
        onClick={handleCopy}
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </Button>
      <pre
        className="text-xs text-gray-100 font-mono p-4 overflow-auto whitespace-pre-wrap break-words"
        style={{ maxHeight }}
      >
        {displayContent}
      </pre>
    </div>
  );
}
