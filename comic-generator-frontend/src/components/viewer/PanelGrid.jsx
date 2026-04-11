import { useState, useEffect } from 'react';
import Panel from './Panel';

// Fix #8: window.innerWidth at render time is not reactive to resizes.
// Use a state + resize listener instead.
function useIsMobile() {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);

    useEffect(() => {
        const handler = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handler);
        return () => window.removeEventListener('resize', handler);
    }, []);

    return isMobile;
}

export default function PanelGrid({ panels, onPanelClick }) {
    const isMobile = useIsMobile();

    if (!panels || panels.length === 0) return null;

    // Use a unified 2-column grid for standard rendering
    let cols = 2;
    // For 5 panels, use a 6-col grid to allow 3-3 and 2-2-2 splits
    if (panels.length === 5) cols = 6;

    return (
        <div
            className="grid gap-3 md:gap-4 w-full max-w-5xl mx-auto bg-white p-4 md:p-8 shadow-2xl border-4 border-gray-100 print:shadow-none print:border-none"
            style={{
                aspectRatio: isMobile ? 'auto' : '2/3',
                gridTemplateColumns: `repeat(${cols}, 1fr)`
            }}
        >
            {panels.map((panel, index) => {
                let style = {};

                if (panels.length === 3) {
                    // 1 large top, 2 small bottom
                    if (index === 0) style.gridColumn = 'span 2';
                    else style.gridColumn = 'span 1';
                } else if (panels.length === 4) {
                    // Standard 2x2
                    style.gridColumn = 'span 1';
                } else if (panels.length === 5) {
                    // Top row: 2 panels (span 3), Bottom row: 3 panels (span 2)
                    if (index < 2) style.gridColumn = 'span 3';
                    else style.gridColumn = 'span 2';
                } else {
                    style.gridColumn = 'span 1'; // fallback
                }

                style.minHeight = isMobile ? '250px' : '0';

                return (
                    <div key={panel.panel_number} className="relative w-full h-full" style={style}>
                        <Panel panel={panel} onClick={onPanelClick} />
                    </div>
                );
            })}
        </div>
    );
}
