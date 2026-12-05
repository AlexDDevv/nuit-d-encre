type FormWrapperProps = {
    onSubmit: React.FormEventHandler<HTMLFormElement>;
    children: React.ReactNode;
    className?: string;
};

export default function FormWrapper({
    onSubmit,
    children,
    className,
}: FormWrapperProps) {
    return (
        <form
            onSubmit={onSubmit}
            className={`border-border bg-card flex w-full flex-col gap-6 rounded-xl border p-8 ${className}`}
        >
            {children}
        </form>
    );
}
