import React from 'react';

interface ErrorMessageProps {
    error: string | null;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ error }) => {
    if (!error) return null;

    return (
        <div className="mx-3 sm:mx-5 mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
        </div>
    );
};