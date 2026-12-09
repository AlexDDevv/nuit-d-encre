/** En-tête de la page Notifications, partagé avec son squelette. */
export default function NotificationsHeader() {
    return (
        <header className="flex flex-col gap-2">
            <h1 className="text-primary font-quote text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
                Notifications
            </h1>
            <p className="text-muted-foreground font-quote text-lg italic leading-snug">
                Les échos de vos pages : qui vous suit, qui répond à vos
                critiques et qui garde vos citations.
            </p>
        </header>
    );
}
