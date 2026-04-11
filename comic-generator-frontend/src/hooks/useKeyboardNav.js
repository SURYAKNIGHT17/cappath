import { useEffect, useRef } from 'react';

// Fix #5: Use a ref to store latest handlers so the effect only runs once,
// avoiding infinite re-subscription when inline handler objects are passed.
export const useKeyboardNav = (handlers) => {
    const handlersRef = useRef(handlers);

    // Keep ref up-to-date with latest handlers without re-running the effect
    useEffect(() => {
        handlersRef.current = handlers;
    });

    useEffect(() => {
        const handleKeyPress = (e) => {
            const handler = handlersRef.current[e.key];
            if (handler) {
                // Only prevent default if not focused in a text input
                if (
                    document.activeElement.tagName !== 'INPUT' &&
                    document.activeElement.tagName !== 'TEXTAREA'
                ) {
                    e.preventDefault();
                    handler();
                }
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, []); // Empty dep array — handler is always current via the ref
};
