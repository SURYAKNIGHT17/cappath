import { Github, Heart } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="bg-gray-900 border-t border-gray-800">
            <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="md:col-span-4">
                        <div className="flex items-center text-white mb-4">
                            <span className="text-xl font-heading tracking-wider">ComicForge AI</span>
                        </div>
                        <p className="mt-4 text-sm text-gray-400">
                            Transforming complex topics into engaging, easy-to-understand comic strips using AI.
                        </p>
                    </div>
                </div>
                
                <div className="mt-12 border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center text-sm text-gray-400">
                    <p>
                        &copy; {new Date().getFullYear()} ComicForge AI. All rights reserved.
                    </p>
                    <div className="mt-4 md:mt-0 space-x-6">
                        <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                        <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
