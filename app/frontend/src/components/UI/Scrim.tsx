import { AnimatePresence, motion } from "motion/react";
import { ScrimProps } from "@/types/types";

/** Voile en fondu derrière un tiroir ou un panneau ; un toucher le referme. */
export default function Scrim({ visible, onClose }: ScrimProps) {
    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    key="scrim"
                    className="bg-scrim/78 backdrop-blur-xs fixed inset-0 z-40"
                    onClick={onClose}
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{
                        opacity: 1,
                        transition: { duration: 0.35, ease: "easeOut" },
                    }}
                    exit={{
                        opacity: 0,
                        transition: { duration: 0.28, ease: "easeIn" },
                    }}
                />
            )}
        </AnimatePresence>
    );
}
