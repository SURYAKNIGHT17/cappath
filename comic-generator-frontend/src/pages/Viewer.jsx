import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Download, ArrowLeft } from 'lucide-react';
import { useComic } from '../hooks/useComic';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import { getStoredComicById } from '../services/localComicStore';
import toast from 'react-hot-toast';

import Button from '../components/shared/Button';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import PageDisplay from '../components/viewer/PageDisplay';
import NavigationControls from '../components/viewer/NavigationControls';
import PageThumbnails from '../components/viewer/PageThumbnails';
import ZoomModal from '../components/viewer/ZoomModal';

export default function Viewer() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { currentComic, setCurrentComic } = useComic();

    const [loading, setLoading] = useState(true);
    const [currentPageNum, setCurrentPageNum] = useState(1);
    const [zoomedPanel, setZoomedPanel] = useState(null);

    // Fetch comic data from local browser storage
    useEffect(() => {
        const fetchComic = async () => {
            setLoading(true);
            try {
                const data = getStoredComicById(id);
                if (!data) throw new Error('Comic not found');
                setCurrentComic(data);
            } catch (err) {
                console.error(err);
                toast.error("Failed to load comic");
                navigate('/gallery');
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchComic();
    }, [id, setCurrentComic, navigate]);

    // Keyboard navigation
    useKeyboardNav({
        'ArrowLeft': () => handlePrevPage(),
        'ArrowRight': () => handleNextPage(),
        'Escape': () => setZoomedPanel(null),
    });

    const handlePrevPage = () => {
        if (currentPageNum > 1) setCurrentPageNum(p => p - 1);
    };

    const handleNextPage = () => {
        if (currentComic && currentPageNum < currentComic.num_pages) {
            setCurrentPageNum(p => p + 1);
        }
    };

    const handleShare = () => {
        const shareUrl = `${window.location.origin}/comic/${id}`;
        navigator.clipboard.writeText(shareUrl);
        toast.success('Shareable link copied to clipboard!');
    };

    const handleDownloadPDF = () => {
        window.print();
        toast.success("Use 'Save as PDF' in the print dialog.");
    };

    if (loading) {
        return <LoadingSpinner text="Reading from ink and paper..." />;
    }

    if (!currentComic) return null;

    const currentPageData = currentComic.pages?.find(p => p.page_number === currentPageNum) ||
        currentComic.pages?.[currentPageNum - 1];

    return (
        <div className="flex flex-col min-h-screen bg-slate-50">
            {/* Top Bar */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm px-4 py-3 flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={() => navigate('/gallery')}>
                    <ArrowLeft className="w-4 h-4 mr-1" /> Collection
                </Button>

                <div className="text-center">
                    <h1 className="font-heading text-xl text-gray-900 truncate max-w-[200px] md:max-w-md">
                        {currentComic.title}
                    </h1>
                </div>

                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={handleShare} className="hidden md:flex">
                        <Share2 className="w-4 h-4 mr-2" /> Share
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleDownloadPDF}>
                        <Download className="w-4 h-4 md:mr-2" /> <span className="hidden md:inline">Download</span>
                    </Button>
                </div>
            </div>

            {/* Mobile share FAB if needed, or just keep in top bar */}

            {/* Main Content */}
            <div className="flex-grow flex flex-col items-center">
                <PageDisplay
                    page={currentPageData}
                    onPanelClick={setZoomedPanel}
                />
            </div>

            {/* Bottom Controls */}
            <div className="bg-white border-t border-gray-200 sticky bottom-0 z-20">
                <NavigationControls
                    currentPage={currentPageNum}
                    totalPages={currentComic.num_pages}
                    onPrev={handlePrevPage}
                    onNext={handleNextPage}
                />

                <PageThumbnails
                    currentPage={currentPageNum}
                    totalPages={currentComic.num_pages}
                    onPageSelect={setCurrentPageNum}
                />
            </div>

            {/* Zoom Modal */}
            <ZoomModal
                panel={zoomedPanel}
                onClose={() => setZoomedPanel(null)}
            />
        </div>
    );
}
