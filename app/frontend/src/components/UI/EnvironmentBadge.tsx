// Inlinée au build (VITE_APP_ENV, variable de l'app front dans CapRover) :
// absente en prod et en dev, « staging » sur la préprod.
const isStaging = import.meta.env.VITE_APP_ENV === "staging";

function EnvironmentBadge() {
    if (!isStaging) return null;

    return (
        <div
            role="status"
            className="border-warning-border bg-warning-subtle text-warning tracking-caps shadow-lift pointer-events-none fixed left-1/2 top-2 z-50 -translate-x-1/2 rounded-full border px-3 py-1 text-xs font-medium uppercase backdrop-blur-sm"
        >
            Préprod
        </div>
    );
}

export default EnvironmentBadge;
