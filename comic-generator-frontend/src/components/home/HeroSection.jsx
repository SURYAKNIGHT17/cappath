import { useNavigate } from 'react-router-dom';
import { ArrowRight, GalleryVerticalEnd } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../shared/Button';

export default function HeroSection() {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col">
            {/* Top Section */}
            <section className="relative pt-20 pb-16 flex items-center justify-center overflow-hidden text-white drop-shadow-md">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="max-w-4xl mx-auto"
                    >
                        <div className="inline-block mb-4 px-4 py-1.5 rounded-full glass-element text-sm font-medium tracking-wide">
                            ✨ Enhance Learning Through Storytelling
                        </div>

                        <h1 className="text-5xl md:text-7xl lg:text-8xl font-heading mb-6 leading-tight tracking-wide drop-shadow-lg">
                            Design Educational Comics <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-cyan-300">
                                with Advanced AI
                            </span>
                        </h1>
                    </motion.div>
                </div>
            </section>

            {/* Bottom Section */}
            <section className="pb-20 relative z-10">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="max-w-2xl mx-auto glass-element p-8"
                    >
                        <p className="text-lg md:text-xl text-slate-200 mb-10 leading-relaxed font-medium">
                            Transform complex concepts, historical events, and technical subjects into engaging, professional-grade comic books. Accelerate learning and retention through powerful visual narratives.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Button
                                size="lg"
                                className="w-full sm:w-auto bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-500/20"
                                onClick={() => navigate('/create')}
                            >
                                Start Creating <ArrowRight className="ml-2 w-5 h-5" />
                            </Button>

                            <Button
                                size="lg"
                                variant="outline"
                                className="w-full sm:w-auto text-white border-2 border-white/40 hover:bg-white/10 hover:text-white font-bold"
                                onClick={() => navigate('/gallery')}
                            >
                                View Gallery <GalleryVerticalEnd className="ml-2 w-5 h-5" />
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
}
