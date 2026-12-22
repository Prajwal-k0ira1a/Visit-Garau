export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-2xl bg-danger/8 px-4 py-3 text-sm font-medium text-danger">
      {message}
    </div>
  );
}
