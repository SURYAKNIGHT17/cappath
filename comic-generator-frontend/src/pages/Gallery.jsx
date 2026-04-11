import { useState, useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { deleteStoredComic, queryStoredComics } from '../services/localComicStore';

import SearchBar from '../components/gallery/SearchBar';
import SortControls from '../components/gallery/SortControls';
import ComicsGrid from '../components/gallery/ComicsGrid';
import Button from '../components/shared/Button';
import Modal from '../components/shared/Modal';

export default function Gallery() {
    const navigate = useNavigate();
    const [comics, setComics] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('newest');
    const [deleteId, setDeleteId] = useState(null);

    // Fetch comics from local browser storage
    useEffect(() => {
        const fetchComics = () => {
            setIsLoading(true);
            try {
                const result = queryStoredComics({ search, sort });
                setComics(result);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load local comics');
            } finally {
                setIsLoading(false);
            }
        };

        const timer = setTimeout(() => fetchComics(), search ? 500 : 0);
        return () => clearTimeout(timer);
    }, [search, sort]);

    // Handle delete in local browser storage
    const handleDeleteConfirm = async () => {
        if (!deleteId) return;

        try {
            deleteStoredComic(deleteId);
            setComics(prev => prev.filter(c => c.id !== deleteId));
            toast.success("Comic removed from collection");
        } catch (err) {
            toast.error("Failed to delete comic");
        } finally {
            setDeleteId(null);
        }
    };

    return (
        <div className="min-h-screen py-8 text-white relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Gallery Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-heading text-white drop-shadow-md">Your Collection</h1>
                        <p className="text-slate-200">Local library of your generated comics</p>
                    </div>
                    <Button
                        onClick={() => navigate('/create')}
                        icon={PlusCircle}
                        className="shrink-0"
                    >
                        Create New
                    </Button>
                </div>

                {/* Controls */}
                <div className="glass-element p-4 mb-8 flex flex-col md:flex-row gap-4 justify-between items-center text-white border border-white/20">
                    <SearchBar value={search} onChange={setSearch} />
                    <SortControls value={sort} onChange={setSort} />
                </div>

                {/* Grid */}
                <ComicsGrid
                    comics={comics}
                    isLoading={isLoading}
                    onDelete={(comic) => setDeleteId(comic.id)}
                />

                { comics.length === 0 && !isLoading && (
                     <div className="text-center py-20 glass-element border-2 border-dashed border-white/30">
                        <p className="text-slate-300 mb-4">Your collection is empty</p>
                        <Button onClick={() => navigate('/create')} variant="secondary" className="bg-white/10 text-white hover:bg-white/20 border-white/30">Start your first story</Button>
                     </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                title="Permanently remove?"
                maxWidth="max-w-md"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setDeleteId(null)}>Keep it</Button>
                        <Button variant="danger" onClick={handleDeleteConfirm}>Remove</Button>
                    </>
                }
            >
                <p className="text-gray-600">
                    This will permanently delete the comic from your local browser storage.
                </p>
            </Modal>
        </div>
    );
}
