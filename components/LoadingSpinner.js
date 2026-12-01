export default function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 animate-fade-in">
      <span className="loading loading-ring loading-lg text-emerald-600" />
      <p className="text-sm font-medium text-emerald-800/70">{text}</p>
    </div>
  );
}
