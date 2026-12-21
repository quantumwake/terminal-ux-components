import React from 'react';
import { TerminalDialog } from './TerminalDialog';
import { TerminalButton } from './TerminalButton';
import { DeleteIcon } from 'lucide-react';
import { StopIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../theme';

export interface TerminalDialogConfirmationProps {
    isOpen?: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    content?: React.ReactNode;
    onCancel?: () => void;
    onAccept?: () => void;
    /** What the action button says: the action itself ("Take out of the team"). Default "Confirm". */
    acceptLabel?: string;
    /** What the other button says. Default "Discard"; "Cancel" when `acceptLabel` is set. */
    cancelLabel?: string;
    /** The look of the action button. `danger` for a removal. Default `secondary`. */
    acceptVariant?: 'primary' | 'secondary' | 'danger';
}

export const TerminalDialogConfirmation: React.FC<TerminalDialogConfirmationProps> = ({
    isOpen,
    onClose,
    title,
    content,
    onCancel,
    onAccept,
    acceptLabel,
    cancelLabel = acceptLabel ? 'Cancel' : 'Discard',
    acceptVariant = 'secondary',
}) => {
    const theme = useTheme();

    const handleCancel = () => {
        if (onCancel) {
            onCancel();
        }
        onClose();
    };

    const handleAccept = () => {
        if (onAccept) {
            onAccept();
        }
        onClose();
    };

    return (
        <TerminalDialog isOpen={isOpen} onClose={onClose} title={title}>
            <div className="flex flex-col space-y-4">
                <div className={`break-words ${theme.text}`}>{content}</div>
                <div className="flex flex-wrap justify-end gap-2">
                    <TerminalButton variant="secondary" onClick={handleCancel} icon={acceptLabel ? undefined : <StopIcon className="w-4 h-4" />} children={<span>{cancelLabel}</span>} />
                    <TerminalButton variant={acceptVariant} onClick={handleAccept} icon={acceptLabel ? undefined : <DeleteIcon className="w-4 h-4" />} children={<span>{acceptLabel || 'Confirm'}</span>} />
                </div>
            </div>
        </TerminalDialog>
    );
};

export default TerminalDialogConfirmation;
