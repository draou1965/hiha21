
import React, { useState } from 'react';

interface ShareButtonProps {
  title: string;
  text: string;
  url?: string;
  variant?: 'emerald' | 'indigo' | 'amber' | 'slate';
  className?: string;
}

const ShareButton: React.FC<ShareButtonProps> = ({ 
  title, 
  text, 
  url = window.location.href, 
  variant = 'emerald',
  className = ""
}) => {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: `SportCenter: ${title}`,
      text: `${text}\n\nCheck this out on SportCenter!`,
      url: url
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error("Failed to copy:", err);
      }
    }
  };

  const colors = {
    emerald: 'text-emerald-500 hover:bg-emerald-500/10',
    indigo: 'text-indigo-500 hover:bg-indigo-500/10',
    amber: 'text-amber-500 hover:bg-amber-500/10',
    slate: 'text-slate-500 hover:bg-slate-500/10'
  };

  return (
    <button
      onClick={handleShare}
      className={`p-2 rounded-xl transition-all flex items-center gap-2 group ${colors[variant]} ${className}`}
      title="Share"
    >
      {copied ? (
        <span className="text-[10px] font-bold uppercase tracking-widest animate-in fade-in zoom-in-95">Copied!</span>
      ) : (
        <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      )}
    </button>
  );
};

export default ShareButton;
