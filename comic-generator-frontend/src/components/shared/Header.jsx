import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, PlusCircle, LayoutGrid, Menu, X, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import Button from './Button';

export default function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const location = useLocation();

    const navItems = [
        { label: 'Home', path: '/', icon: null },
        { label: 'Create', path: '/create', icon: PlusCircle },
        { label: 'Gallery', path: '/gallery', icon: LayoutGrid },
    ];

    const isActive = (path) => {
        if (path === '/' && location.pathname !== '/') return false;
        return location.pathname.startsWith(path);
    };

    return (
        <header className="glass-element sticky top-0 z-40 !rounded-none !border-x-0 !border-t-0 border-b border-white/20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white transfrom group-hover:rotate-12 transition-transform shadow-md">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <span className="font-heading text-2xl tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 group-hover:from-purple-600 group-hover:to-indigo-600 transition-all duration-300">
                            ComicForge AI
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-8">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={clsx(
                                    "flex items-center gap-1.5 text-sm font-semibold transition-colors drop-shadow-md",
                                    isActive(item.path)
                                        ? "text-indigo-400"
                                        : "text-slate-200 hover:text-white"
                                )}
                            >
                                {item.icon && <item.icon className="w-4 h-4" />}
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="md:hidden p-2 rounded-md text-slate-200 hover:text-white hover:bg-white/10"
                    >
                        {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation */}
            {isMenuOpen && (
                <div className="md:hidden glass-element !rounded-none !border-x-0 !border-b-0 border-t border-white/20">
                    <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setIsMenuOpen(false)}
                                className={clsx(
                                    "block px-3 py-2 rounded-md text-base font-medium flex items-center gap-2",
                                    isActive(item.path)
                                        ? "bg-indigo-500/20 text-indigo-300"
                                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                                )}
                            >
                                {item.icon && <item.icon className="w-5 h-5" />}
                                {item.label}
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </header>
    );
}
