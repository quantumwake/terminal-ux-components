import React from 'react';
import { Dialog as HeadlessDialog, DialogPanel as HeadlessDialogPanel, DialogTitle as HeadlessDialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import { useTheme } from '../theme';

export interface TerminalDialogProps {
    isOpen?: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    children?: React.ReactNode;
    /**
     * The panel's width: Tailwind classes ('w-full max-w-2xl'), or a CSS
     * length ('30rem', '640px', '60vw'). A length is applied inline and
     * capped at the viewport, so it works whatever the host's Tailwind
     * generated. Default: 28rem, full width on a phone.
     */
    width?: string;
}

const DEFAULT_WIDTH = 'w-full max-w-md';

// isCssLength is whether a width is a length ('30rem', '640px', 'min(90vw, 40rem)')
// rather than Tailwind classes. Before this, a length was put in className,
// matched no class, and the panel grew to its content.
export function isCssLength(width: string): boolean {
    return /^(\d+(\.\d+)?(px|rem|em|vw|ch|%)|(min|max|clamp|calc)\(.*\))$/.test(width.trim());
}

// panelSizing is the panel's width as classes and inline style. The default
// is written both ways, so it holds even when the host's Tailwind did not
// generate the classes.
function panelSizing(width: string): { className: string; style: React.CSSProperties } {
    if (width === DEFAULT_WIDTH) return { className: width, style: { width: '100%', maxWidth: '28rem' } };
    if (!isCssLength(width)) return { className: width, style: {} };
    return { className: '', style: { width: width.trim(), maxWidth: '100%' } };
}

export const TerminalDialog: React.FC<TerminalDialogProps> = ({
    isOpen,
    onClose,
    title,
    children,
    width = DEFAULT_WIDTH,
}) => {
    // Theme is accessed for consistency with other terminal components.
    useTheme();
    const sizing = panelSizing(width);

    return (
        <HeadlessDialog open={!!isOpen} onClose={onClose} className="relative z-50">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />

            {/* Dialog container */}
            <div className="fixed inset-0 flex items-center justify-center p-4">
                <HeadlessDialogPanel style={sizing.style} className={`
                    ${sizing.className}
                    bg-midnight-surface
                    border border-midnight-border
                    rounded-lg
                    shadow-[0_8px_32px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.05)]
                    overflow-hidden
                `}>
                    {/* Dialog header */}
                    <div className="flex justify-between items-center px-5 py-4 bg-midnight-elevated/50 border-b border-midnight-border">
                        <HeadlessDialogTitle className="text-base font-semibold text-midnight-text-primary tracking-wide">
                            {title}
                        </HeadlessDialogTitle>
                        <button
                            onClick={onClose}
                            aria-label="Close"
                            className="p-1.5 rounded-md text-midnight-text-muted hover:text-midnight-text-primary hover:bg-midnight-raised/50 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Dialog body */}
                    <div className="p-5">{children}</div>
                </HeadlessDialogPanel>
            </div>
        </HeadlessDialog>
    );
};

export default TerminalDialog;
