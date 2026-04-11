import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, Circle, XCircle } from 'lucide-react';
import Button from '../shared/Button';
import { formatTimeRemaining } from '../../utils/helpers';

export default function GenerationProgress({ status, onCancel }) {
    // Mock estimation logic - in real app, backend might provide this
    const estimatedTotalTime = 200; // seconds
    const timeLeft = Math.max(0, estimatedTotalTime - (status?.progress || 0) * 2);

    const steps = [
        { id: 1, label: 'Researching topic', icon: '🧠' },
        { id: 2, label: 'Structuring educational plot', icon: '✍️' },
        { id: 3, label: 'Drawing study materials', icon: '🎨' },
    ];

    // Determine current step index based on status text or progress
    let currentStepIndex = 0;
    if (status?.progress > 30) currentStepIndex = 1;
    if (status?.progress > 90) currentStepIndex = 2;

    // Or usage status message to map strictly if available
    // For now, simple progress mapping

    return (
        <div className="glass-element rounded-xl shadow-xl overflow-hidden max-w-2xl mx-auto border border-white/20 p-8">
            <div className="text-center mb-0">
                <h2 className="text-2xl font-bold font-heading text-white drop-shadow-md mb-2">
                    Creating Your Comic... 🎨
                </h2>
                <p className="text-slate-300">
                    Estimated time remaining: <span className="font-mono font-medium text-indigo-300">{formatTimeRemaining(timeLeft)}</span>
                </p>
            </div>

            {/* Sphere Loader Animation */}
            <div className="flex w-full justify-center my-6">
                <div className="loader scale-150">
                    <div className="sphere"></div>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                        <defs>
                            <mask id="waves" maskUnits="userSpaceOnUse">
                                <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                                    <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                                    <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                                    <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                                </g>
                            </mask>
                            <mask id="blurriness" maskUnits="userSpaceOnUse">
                                <g>
                                    <circle cx="50" cy="50" r="50" fill="white"></circle>
                                    <ellipse cx="50" cy="50" rx="25" ry="25" fill="black"></ellipse>
                                </g>
                            </mask>
                            <mask id="clipping" maskUnits="userSpaceOnUse">
                                <ellipse cx="50" cy="50" rx="25" ry="50" fill="white"></ellipse>
                            </mask>
                            <mask id="fade" maskUnits="userSpaceOnUse">
                                <ellipse cx="50" cy="50" rx="45" ry="50" fill="white"></ellipse>
                            </mask>
                        </defs>
                        <g id="shapes" mask="url(#fade)">
                            <g mask="url(#clipping)">
                                <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                            </g>
                            <g mask="url(#blurriness)">
                                <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                            </g>
                        </g>
                    </svg>
                </div>
            </div>

            {/* Steps List */}
            <div className="space-y-4 mb-8">
                {steps.map((step, index) => {
                    const isCompleted = index < currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    const isPending = index > currentStepIndex;

                    return (
                        <div
                            key={step.id}
                            className={`flex items-center p-3 rounded-lg border transition-all ${isCurrent ? 'bg-indigo-900/30 border-indigo-400/50' : 'border-transparent'
                                }`}
                        >
                            <div className="mr-4">
                                {isCompleted ? (
                                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                                ) : isCurrent ? (
                                    <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                                ) : (
                                    <Circle className="w-6 h-6 text-gray-300" />
                                )}
                            </div>

                            <div className="flex-1">
                                <p className={`font-medium ${isPending ? 'text-slate-400' : 'text-white'}`}>
                                    {step.label} {step.icon}
                                </p>
                                {isCurrent && status?.message && (
                                    <p className="text-sm text-indigo-300 mt-1">{status.message}...</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="flex justify-center">
                <Button
                    variant="danger"
                    variantType="outline"
                    className="bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/50"
                    onClick={onCancel}
                    icon={XCircle}
                >
                    Cancel Generation
                </Button>
            </div>
        </div>
    );
}
