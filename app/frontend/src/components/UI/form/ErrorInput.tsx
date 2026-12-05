type ErrorInputProps = {
    message: string;
    id?: string;
};

export default function ErrorInput({ message, id }: ErrorInputProps) {
    return (
        <p id={id} className="text-error text-xs font-medium" role="alert">
            {message}
        </p>
    );
}
